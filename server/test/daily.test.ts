import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApi } from './helpers.ts';

const { call, db } = await startApi();

const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString();
const insert = db.prepare('INSERT INTO orders (customer, status, total_cents, created_at) VALUES (?, ?, ?, ?)');
insert.run('Ada', 'pending', 1000, day(1));
insert.run('Ada', 'shipped', 500, day(1));
insert.run('Ada', 'cancelled', 9999, day(1));
insert.run('Ada', 'pending', 700, day(5));

test('adds up each day, without cancelled orders, and includes empty days', async () => {
  const { body } = await call('GET', '/stats/daily?days=3');
  assert.equal(body.length, 3);
  assert.deepEqual(body[0], { date: day(2).slice(0, 10), orders: 0, revenue_cents: 0 });
  assert.deepEqual(body[1], { date: day(1).slice(0, 10), orders: 2, revenue_cents: 1500 });
});

test('uses 14 days by default and checks the range', async () => {
  const { body } = await call('GET', '/stats/daily');
  assert.equal(body.length, 14);
  assert.equal(body.reduce((sum: number, d: any) => sum + d.orders, 0), 3);
  for (const days of ['0', '91', 'x']) assert.equal((await call('GET', `/stats/daily?days=${days}`)).status, 400);
});
