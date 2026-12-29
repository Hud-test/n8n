// The request mix. `weight` sets how often the generator picks a scenario.
// `expected` lists the status codes that count as a success.

/** A small seeded PRNG, so the same seed gives the same sequence of requests. */
export function makeRandom(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const CUSTOMERS = ['Acme', 'Globex', 'Initech', 'Umbrella', 'Hooli'];

function randomOrder(random) {
	const items = Array.from({ length: 1 + Math.floor(random() * 5) }, (_, index) => ({
		sku: `SKU-${index}`,
		price: Math.round(random() * 20000) / 100,
		quantity: 1 + Math.floor(random() * 4),
	}));
	return { customer: CUSTOMERS[Math.floor(random() * CUSTOMERS.length)], items };
}

export const SCENARIOS = [
	{
		name: 'order',
		weight: 40,
		expected: [200],
		request: (random) => ({
			method: 'POST',
			path: '/webhook/traffic-orders',
			body: randomOrder(random),
		}),
	},
	{
		name: 'report',
		weight: 15,
		expected: [200],
		request: () => ({ method: 'GET', path: '/webhook/traffic-report' }),
	},
	{
		name: 'cpu',
		weight: 10,
		expected: [200],
		request: (random) => ({
			method: 'GET',
			path: `/webhook/traffic-cpu?limit=${5000 + Math.floor(random() * 45000)}`,
		}),
	},
	{
		name: 'slow',
		weight: 5,
		expected: [200],
		request: () => ({ method: 'GET', path: '/webhook/traffic-slow' }),
	},
	{
		name: 'invalid-order',
		weight: 5,
		expected: [500],
		request: () => ({
			method: 'POST',
			path: '/webhook/traffic-orders',
			body: { customer: 'Acme', items: [] },
		}),
	},
	{
		name: 'failing',
		weight: 5,
		expected: [500],
		request: () => ({ method: 'POST', path: '/webhook/traffic-failing', body: {} }),
	},
	{
		name: 'unknown-webhook',
		weight: 5,
		expected: [404],
		request: () => ({ method: 'GET', path: '/webhook/traffic-does-not-exist' }),
	},
	{
		name: 'editor',
		weight: 5,
		expected: [200],
		request: () => ({ method: 'GET', path: '/' }),
	},
	{
		name: 'settings',
		weight: 5,
		expected: [200],
		request: () => ({ method: 'GET', path: '/rest/settings' }),
	},
	{
		name: 'health',
		weight: 5,
		expected: [200],
		request: () => ({ method: 'GET', path: '/healthz' }),
	},
];

export function pickScenario(random, scenarios = SCENARIOS) {
	const total = scenarios.reduce((sum, { weight }) => sum + weight, 0);
	let point = random() * total;
	for (const scenario of scenarios) {
		point -= scenario.weight;
		if (point < 0) return scenario;
	}
	return scenarios[scenarios.length - 1];
}
