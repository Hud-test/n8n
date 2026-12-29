import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApi } from './helpers.ts';

const { base, call } = await startApi();

test('exports orders as CSV with safe cells', async () => {
  const items = [{ productId: 5, quantity: 1 }];
  for (const customer of ['Ada', 'Hopper, "Grace"', '=1+1']) await call('POST', '/orders', { customer, items });

  const res = await fetch(`${base}/api/orders.csv`);
  assert.match(res.headers.get('content-type') ?? '', /^text\/csv/);
  assert.match(res.headers.get('content-disposition') ?? '', /orders\.csv/);
  const lines = (await res.text()).split('\r\n');
  assert.equal(lines[0], 'id,customer,status,total_cents,created_at');
  assert.match(lines[1], /^1,Ada,pending,900,/);
  assert.match(lines[2], /^2,"Hopper, ""Grace""",pending,/);
  assert.match(lines[3], /^3,'=1\+1,pending,/);
  assert.equal(lines.length, 5);
});
