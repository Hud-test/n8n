/** Nearest-rank percentile of a sorted array. */
export function percentile(sorted, p) {
	if (sorted.length === 0) return 0;
	const rank = Math.ceil((p / 100) * sorted.length);
	return sorted[Math.max(0, rank - 1)];
}

/** Collects one entry for each request and gives a summary for each scenario. */
export function createStats() {
	const byScenario = new Map();

	return {
		record(name, { status, durationMs, ok }) {
			let entry = byScenario.get(name);
			if (!entry) {
				entry = { ok: 0, unexpected: 0, statuses: {}, durations: [] };
				byScenario.set(name, entry);
			}
			entry[ok ? 'ok' : 'unexpected']++;
			entry.statuses[status] = (entry.statuses[status] ?? 0) + 1;
			entry.durations.push(durationMs);
		},

		summary() {
			return [...byScenario].map(([scenario, entry]) => {
				const sorted = [...entry.durations].sort((a, b) => a - b);
				return {
					scenario,
					requests: sorted.length,
					ok: entry.ok,
					unexpected: entry.unexpected,
					statuses: Object.entries(entry.statuses)
						.map(([status, count]) => `${status}:${count}`)
						.join(' '),
					p50: Math.round(percentile(sorted, 50)),
					p95: Math.round(percentile(sorted, 95)),
					max: Math.round(sorted.at(-1) ?? 0),
				};
			});
		},
	};
}
