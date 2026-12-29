import assert from 'node:assert/strict';
import { test } from 'node:test';
import { percentile } from '../src/metrics.ts';
import { startApi } from './helpers.ts';

const { call } = await startApi();

test('counts requests and errors for each route', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const path of ['/products/1', '/products/2', '/products/999', '/lab/error', '/unknown/1', '/unknown/2']) {
    await call('GET', path);
  }
  const { body } = await call('GET', '/metrics');
  const route = (name: string) => {
    const { requests, clientErrors, serverErrors } = body.routes.find((r: any) => r.route === name);
    return [requests, clientErrors, serverErrors];
  };
  assert.deepEqual(route('GET /api/products/:id'), [3, 1, 0]);
  assert.deepEqual(route('GET /api/lab/error'), [1, 0, 1]);
  assert.deepEqual(route('other'), [2, 2, 0]);
  assert.equal(body.routes.length, 3);
  assert.ok(body.memoryMb > 0);
});

test('measures how long a request takes', async () => {
  await call('GET', '/lab/slow?ms=60');
  const { body } = await call('GET', '/metrics');
  assert.ok(body.routes.find((r: any) => r.route === 'GET /api/lab/slow').p50Ms >= 55);
});

test('calculates percentiles', () => {
  const values = Array.from({ length: 100 }, (_, i) => i + 1);
  assert.equal(percentile(values, 0.5), 50);
  assert.equal(percentile(values, 0.95), 95);
  assert.equal(percentile([7], 0.95), 7);
  assert.equal(percentile([], 0.5), 0);
});
