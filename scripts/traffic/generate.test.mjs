import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, beforeEach, describe, it } from 'node:test';

import { readConfig, runTraffic, setUpWorkflows } from './generate.mjs';
import { makeRandom, pickScenario, SCENARIOS } from './scenarios.mjs';
import { createStats, percentile } from './stats.mjs';
import { buildWorkflows } from './workflows.mjs';

describe('readConfig', () => {
	it('uses defaults and removes the slash at the end of the URL', () => {
		assert.deepEqual(readConfig({ N8N_BASE_URL: 'https://example.com/' }), {
			baseUrl: 'https://example.com',
			apiKey: undefined,
			rps: 5,
			durationSeconds: 60,
			seed: 1,
		});
	});

	for (const env of [{ TRAFFIC_RPS: 'abc' }, { TRAFFIC_RPS: '51' }, { TRAFFIC_DURATION: '0' }]) {
		it(`rejects ${JSON.stringify(env)}`, () => {
			assert.throws(() => readConfig(env));
		});
	}
});

describe('scenarios', () => {
	it('gives the same sequence for the same seed', () => {
		const sequence = (seed) => {
			const random = makeRandom(seed);
			return Array.from({ length: 50 }, () => pickScenario(random).name);
		};
		assert.deepEqual(sequence(7), sequence(7));
		assert.notDeepEqual(sequence(7), sequence(8));
	});

	it('only calls webhooks that a demo workflow registers', () => {
		const registered = buildWorkflows().map(({ nodes }) => {
			const { httpMethod, path } = nodes[0].parameters;
			return `${httpMethod} /webhook/${path}`;
		});
		const called = SCENARIOS.filter(({ expected }) => !expected.includes(404))
			.map(({ request }) => request(makeRandom(1)))
			.filter(({ path }) => path.startsWith('/webhook/'))
			.map(({ method, path }) => `${method} ${path.split('?')[0]}`);
		assert.deepEqual(new Set(called), new Set(registered));
	});
});

describe('buildWorkflows', () => {
	it('only connects nodes that exist', () => {
		for (const { nodes, connections } of buildWorkflows()) {
			const names = new Set(nodes.map(({ name }) => name));
			assert.equal(names.size, nodes.length);
			for (const [source, { main }] of Object.entries(connections)) {
				assert.ok(names.has(source));
				for (const { node } of main.flat()) assert.ok(names.has(node));
			}
		}
	});
});

describe('stats', () => {
	it('calculates nearest-rank percentiles', () => {
		const values = Array.from({ length: 100 }, (_, index) => index + 1);
		assert.equal(percentile(values, 50), 50);
		assert.equal(percentile(values, 95), 95);
		assert.equal(percentile([], 95), 0);
	});

	it('counts expected and unexpected responses', () => {
		const stats = createStats();
		stats.record('a', { status: 200, durationMs: 10, ok: true });
		stats.record('a', { status: 502, durationMs: 30, ok: false });
		assert.deepEqual(stats.summary(), [
			{
				scenario: 'a',
				requests: 2,
				ok: 1,
				unexpected: 1,
				statuses: '200:1 502:1',
				p50: 10,
				p95: 30,
				max: 30,
			},
		]);
	});
});

describe('with a server', () => {
	let server;
	let baseUrl;
	let requests;
	let workflows;
	let statuses;

	before(async () => {
		server = http.createServer((req, res) => {
			requests.push(`${req.method} ${req.url}`);
			res.setHeader('Content-Type', 'application/json');
			if (req.url.endsWith('/publication-status')) {
				const status = statuses.shift();
				if (!status) res.statusCode = 404;
				res.end(JSON.stringify({ status, errorMessage: null }));
			} else if (req.method === 'GET' && req.url.startsWith('/api/v1/workflows')) {
				res.end(JSON.stringify({ data: workflows, nextCursor: null }));
			} else {
				res.end(JSON.stringify({ id: 'new' }));
			}
		});
		await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
		baseUrl = `http://127.0.0.1:${server.address().port}`;
	});
	beforeEach(() => {
		requests = [];
		workflows = [];
		statuses = [];
	});
	after(() => server.close());

	it('sends the requested number of requests', async () => {
		const summary = await runTraffic({ baseUrl, rps: 50, durationSeconds: 0.4, seed: 1 });
		assert.equal(requests.length, 20);
		assert.equal(
			summary.reduce((sum, row) => sum + row.requests, 0),
			20,
		);
	});

	it('creates and publishes only the missing workflows', async () => {
		const [first, second] = buildWorkflows();
		workflows = [
			{ id: '1', name: first.name, activeVersionId: 'v1' },
			{ id: '2', name: second.name, activeVersionId: null },
		];
		await setUpWorkflows({ baseUrl, apiKey: 'key' });
		const created = requests.filter((request) => request === 'POST /api/v1/workflows');
		assert.equal(created.length, buildWorkflows().length - 2);
		assert.ok(requests.includes('POST /api/v1/workflows/2/publish'));
		assert.ok(!requests.includes('POST /api/v1/workflows/1/publish'));
	});

	it('waits until a published workflow is active', async () => {
		const [first, ...others] = buildWorkflows();
		workflows = [
			{ id: '1', name: first.name, activeVersionId: null },
			...others.map(({ name }) => ({ id: '2', name, activeVersionId: 'v1' })),
		];
		statuses = ['in_progress', 'published'];
		await setUpWorkflows({ baseUrl, apiKey: 'key' });
		const checks = requests.filter((request) => request.endsWith('/1/publication-status'));
		assert.equal(checks.length, 2);
	});

	it('stops when a workflow does not start', async () => {
		statuses = ['failed'];
		await assert.rejects(setUpWorkflows({ baseUrl, apiKey: 'key' }), /did not start: failed/);
	});
});
