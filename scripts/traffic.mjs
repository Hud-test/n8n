// Sends mixed traffic to the shop. Settings: BASE_URL, RPS (max 50), DURATION (seconds),
// SEED (a whole number: the same seed sends the same mix of requests).
const base = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const rps = Math.min(Math.max(Number(process.env.RPS) || 5, 0.1), 50);
const duration = Math.max(Number(process.env.DURATION) || 60, 1);

const seed = Number.parseInt(process.env.SEED ?? '', 10) || Math.floor(Math.random() * 2 ** 31);
let state = seed;
// Mulberry32, a small random number generator that accepts a seed.
function next() {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}
const random = (n) => Math.floor(next() * n);
const pick = (list) => list[random(list.length)];
let lastOrderId = 0;

const order = () => ({
  customer: pick(['Ada', 'Grace', 'Linus', 'Margaret', 'Alan']),
  items: Array.from({ length: 1 + random(3) }, () => ({ productId: 1 + random(12), quantity: 1 + random(3) })),
});

// [weight, name, expected status, request]
const scenarios = [
  [10, 'open page', 200, () => ['GET', pick(['/', '/orders', '/dashboard'])]],
  [25, 'list products', 200, () => ['GET', '/api/products']],
  [10, 'search', 200, () => ['GET', `/api/products?q=${pick(['ca', 'k', 'lamp', 'zzz'])}`]],
  [20, 'view product', 200, () => ['GET', `/api/products/${1 + random(12)}`]],
  [12, 'create order', 201, () => ['POST', '/api/orders', order()]],
  [8, 'list orders', 200, () => ['GET', '/api/orders']],
  [5, 'update order', 200, () => lastOrderId
    ? ['PATCH', `/api/orders/${lastOrderId}`, { status: pick(['shipped', 'delivered', 'cancelled']) }]
    : ['GET', '/api/orders']],
  [4, 'stats', 200, () => ['GET', '/api/stats']],
  [2, 'slow', 200, () => ['GET', `/api/lab/slow?ms=${500 + random(1500)}`]],
  [2, 'bad order', 400, () => ['POST', '/api/orders', { customer: '', items: [] }]],
  [1, 'not found', 404, () => ['GET', '/api/products/999']],
  [1, 'server error', 500, () => ['GET', '/api/lab/error']],
];
const totalWeight = scenarios.reduce((sum, [weight]) => sum + weight, 0);
const stats = new Map();

async function send() {
  let n = random(totalWeight);
  const [, name, expected, build] = scenarios.find(([weight]) => (n -= weight) < 0);
  const [method, path, body] = build();
  const start = performance.now();
  let status = 'network error';
  try {
    const res = await fetch(base + path, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    status = res.status;
    const text = await res.text();
    if (status === 201) lastOrderId = JSON.parse(text).id;
  } catch {}
  const entry = stats.get(name) ?? { times: [], unexpected: 0 };
  entry.times.push(performance.now() - start);
  if (status !== expected) {
    entry.unexpected++;
    console.error(`${name}: expected ${expected}, got ${status}`);
  }
  stats.set(name, entry);
}

const count = Math.round(rps * duration);
console.log(`Sending ${count} requests to ${base} (${rps} per second, seed ${seed})`);
const start = performance.now();
const pending = [];
for (let i = 0; i < count; i++) {
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, start + (i * 1000) / rps - performance.now())));
  pending.push(send());
}
await Promise.all(pending);

const rows = [...stats].map(([name, { times, unexpected }]) => {
  times.sort((a, b) => a - b);
  const at = (p) => Math.round(times[Math.min(times.length - 1, Math.floor(times.length * p))]);
  return { name, requests: times.length, unexpected, 'p50 ms': at(0.5), 'p95 ms': at(0.95) };
});
console.table(rows);
const unexpected = rows.reduce((sum, row) => sum + row.unexpected, 0);
console.log(`${unexpected} unexpected responses`);
process.exitCode = unexpected ? 1 : 0;
