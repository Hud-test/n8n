import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.ts';
import { openDb } from '../src/db.ts';

const server = createApp(openDb(':memory:')).listen(0);
let base = '';
before(async () => {
  if (!server.listening) await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});
after(() => server.close());

async function call(method: string, path: string, body?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json()) as any };
}

test('lists, searches and filters products', async () => {
  assert.equal((await call('GET', '/products')).body.length, 12);
  assert.deepEqual((await call('GET', '/products?q=KITE')).body.map((p: any) => p.name), ['Kite']);
  assert.equal((await call('GET', '/products?category=Office')).body.length, 3);
  assert.equal((await call('GET', '/products?q=%25')).body.length, 0);
});

test('returns 404 for things that do not exist', async () => {
  for (const path of ['/products/999', '/products/abc', '/orders/999', '/nothing']) {
    assert.equal((await call('GET', path)).status, 404, path);
  }
  assert.equal((await call('PATCH', '/orders/999', { status: 'shipped' })).status, 404);
});

test('creates an order with server prices, then updates it', async () => {
  const items = [{ productId: 1, quantity: 2 }, { productId: 5, quantity: 1 }, { productId: 1, quantity: 1 }];
  const created = await call('POST', '/orders', { customer: ' Ada ', items });
  assert.equal(created.status, 201);
  assert.equal(created.body.customer, 'Ada');
  assert.equal(created.body.total_cents, 3 * 1200 + 900);
  assert.equal(created.body.items.length, 2);

  const path = `/orders/${created.body.id}`;
  assert.equal((await call('PATCH', path, { status: 'lost' })).status, 400);
  assert.equal((await call('GET', '/stats')).body.revenue_cents, 4500);
  assert.equal((await call('PATCH', path, { status: 'cancelled' })).body.status, 'cancelled');
  const stats = (await call('GET', '/stats')).body;
  assert.equal(stats.revenue_cents, 0);
  assert.deepEqual(stats.byStatus, [{ status: 'cancelled', count: 1 }]);
});

test('rejects invalid orders', async () => {
  const good = [{ productId: 1, quantity: 1 }];
  for (const body of [
    {}, { customer: '', items: good }, { customer: 'x'.repeat(61), items: good }, { customer: 'Ada', items: [] },
    { customer: 'Ada', items: [null] }, { customer: 'Ada', items: [{ productId: 1, quantity: 0 }] },
    { customer: 'Ada', items: [{ productId: 1, quantity: '2' }] }, { customer: 'Ada', items: [{ productId: 99, quantity: 1 }] },
  ]) {
    assert.equal((await call('POST', '/orders', body)).status, 400, JSON.stringify(body));
  }
});

test('lab endpoints are slow and broken on purpose', async (t) => {
  t.mock.method(console, 'error', () => {});
  assert.equal((await call('GET', '/lab/slow?ms=20')).body.waitedMs, 20);
  const failed = await call('GET', '/lab/error');
  assert.equal(failed.status, 500);
  assert.deepEqual(failed.body, { error: 'Internal server error' });
});
