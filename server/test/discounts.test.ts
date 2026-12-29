import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { openDb } from '../src/db.ts';
import { startApi } from './helpers.ts';

const { call } = await startApi();
const order = { customer: 'Ada', items: [{ productId: 5, quantity: 1 }, { productId: 11, quantity: 1 }] };

test('looks up a code in upper or lower case', async () => {
  assert.deepEqual((await call('GET', '/discounts/welcome10')).body, { code: 'WELCOME10', percent: 10 });
  assert.equal((await call('GET', '/discounts/NOPE')).status, 404);
});

test('takes the discount off the total', async () => {
  const { body } = await call('POST', '/orders', { ...order, discountCode: 'summer25' });
  assert.equal(body.discount_code, 'SUMMER25');
  assert.equal(body.discount_cents, 700);
  assert.equal(body.total_cents, 2100);

  const plain = (await call('POST', '/orders', order)).body;
  assert.equal(plain.total_cents, 2800);
  assert.equal(plain.discount_code, null);
});

test('rejects unknown and invalid codes', async () => {
  for (const discountCode of ['NOPE', 25, null]) {
    assert.equal((await call('POST', '/orders', { ...order, discountCode })).status, 400);
  }
});

test('upgrades a database without discount columns', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'shop-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'shop.db');
  const old = new DatabaseSync(path);
  old.exec(`
    CREATE TABLE orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT, customer TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', total_cents INTEGER NOT NULL, created_at TEXT NOT NULL
    );
    INSERT INTO orders (customer, total_cents, created_at) VALUES ('Ada', 900, '2026-01-01');
  `);
  old.close();

  openDb(path).close();
  const db = openDb(path);
  const row = db.prepare('SELECT * FROM orders').get();
  db.close();
  assert.equal(row?.discount_cents, 0);
  assert.equal(row?.discount_code, null);
  assert.equal(row?.total_cents, 900);
});
