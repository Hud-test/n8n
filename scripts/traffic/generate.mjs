#!/usr/bin/env node
// Sends a steady mix of requests to an n8n instance, to give observability tools
// something to show. See README.md.

import { pathToFileURL } from 'node:url';

import { makeRandom, pickScenario, SCENARIOS } from './scenarios.mjs';
import { createStats } from './stats.mjs';
import { buildWorkflows, WORKFLOW_PREFIX } from './workflows.mjs';

const MAX_RPS = 50;
const REQUEST_TIMEOUT_MS = 30_000;
const ACTIVATION_TIMEOUT_MS = 30_000;

export function readConfig(env) {
	const number = (name, fallback) => {
		const value = env[name] === undefined ? fallback : Number(env[name]);
		if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a positive number`);
		return value;
	};
	const rps = number('TRAFFIC_RPS', 5);
	if (rps > MAX_RPS) throw new Error(`TRAFFIC_RPS must not be more than ${MAX_RPS}`);
	return {
		baseUrl: (env.N8N_BASE_URL ?? 'http://localhost:5678').replace(/\/+$/, ''),
		apiKey: env.N8N_API_KEY,
		rps,
		durationSeconds: number('TRAFFIC_DURATION', 60),
		seed: number('SEED', 1),
	};
}

function createApi({ baseUrl, apiKey }) {
	return async (method, path, body) => {
		const response = await fetch(`${baseUrl}/api/v1${path}`, {
			method,
			headers: { 'X-N8N-API-KEY': apiKey, 'Content-Type': 'application/json' },
			body: body && JSON.stringify(body),
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});
		if (!response.ok) {
			throw new Error(`${method} ${path} gave ${response.status}: ${await response.text()}`, {
				cause: response.status,
			});
		}
		return await response.json();
	};
}

/** n8n activates the webhooks in the background, so a publish request returns too early. */
async function waitUntilActive(api, id) {
	const deadline = Date.now() + ACTIVATION_TIMEOUT_MS;
	while (Date.now() < deadline) {
		let result;
		try {
			result = await api('GET', `/workflows/${id}/publication-status`);
		} catch (error) {
			// The instance publishes synchronously, so the webhooks are active already.
			if (error.cause === 404) return;
			throw error;
		}
		if (result.status === 'published') return;
		if (result.status !== 'in_progress') {
			throw new Error(`Workflow ${id} did not start: ${result.errorMessage ?? result.status}`);
		}
		await new Promise((resolve) => setTimeout(resolve, 200));
	}
	throw new Error(`Workflow ${id} did not start in ${ACTIVATION_TIMEOUT_MS / 1000} s`);
}

/** Creates and publishes the demo workflows that the instance does not have yet. */
export async function setUpWorkflows(config) {
	const api = createApi(config);
	const existing = new Map();
	let cursor;
	do {
		const page = await api('GET', `/workflows?limit=250${cursor ? `&cursor=${cursor}` : ''}`);
		for (const workflow of page.data) existing.set(workflow.name, workflow);
		cursor = page.nextCursor && encodeURIComponent(page.nextCursor);
	} while (cursor);

	for (const definition of buildWorkflows()) {
		const label = definition.name.slice(WORKFLOW_PREFIX.length);
		const found = existing.get(definition.name);
		if (found?.activeVersionId) {
			console.log(`  = ${label} (already published)`);
			continue;
		}
		const { id } = found ?? (await api('POST', '/workflows', definition));
		await api('POST', `/workflows/${id}/publish`, {});
		await waitUntilActive(api, id);
		console.log(`  + ${label} (published)`);
	}
}

async function send(config, scenario, random, stats) {
	const { method, path, body } = scenario.request(random);
	const startedAt = performance.now();
	let status;
	try {
		const response = await fetch(config.baseUrl + path, {
			method,
			headers: body && { 'Content-Type': 'application/json' },
			body: body && JSON.stringify(body),
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});
		await response.arrayBuffer();
		status = response.status;
	} catch (error) {
		status = error.name === 'TimeoutError' ? 'timeout' : 'network-error';
	}
	stats.record(scenario.name, {
		status,
		durationMs: performance.now() - startedAt,
		ok: scenario.expected.includes(status),
	});
}

/**
 * Starts requests at a fixed rate and does not wait for the responses, so a slow
 * instance gets the same load as a fast one. Resolves when all requests end.
 */
export async function runTraffic(config, scenarios = SCENARIOS) {
	const random = makeRandom(config.seed);
	const stats = createStats();
	const total = Math.max(1, Math.round(config.rps * config.durationSeconds));
	const startedAt = performance.now();
	const pending = [];

	for (let i = 0; i < total; i++) {
		const delay = startedAt + (i * 1000) / config.rps - performance.now();
		if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
		pending.push(send(config, pickScenario(random, scenarios), random, stats));
	}
	await Promise.all(pending);
	return stats.summary();
}

async function main() {
	const config = readConfig(process.env);

	if (config.apiKey) {
		console.log(`Set up the demo workflows on ${config.baseUrl}`);
		await setUpWorkflows(config);
	} else {
		console.log('N8N_API_KEY is not set. The demo workflows must exist already.');
	}

	console.log(`Send ${config.rps} requests per second for ${config.durationSeconds} s`);
	const summary = await runTraffic(config);
	console.table(summary);
	if (summary.some(({ unexpected }) => unexpected > 0)) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	await main();
}
