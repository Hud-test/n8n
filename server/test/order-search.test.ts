import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApi } from './helpers.ts';

const { call } = await startApi();

for (const customer of ['Ada', 'Grace', 'ada lovelace', '100%']) {
  await call('POST', '/orders', { customer, items: [{ productId: 1, quantity: 1 }] });
}
await call('PATCH', '/orders/3', { status: 'shipped' });
const ids = async (query: string) => (await call('GET', `/orders?${query}`)).body.map((o: any) => o.id);

test('searches orders by part of the customer name', async () => {
  assert.deepEqual(await ids('q=ADA'), [3, 1]);
  assert.deepEqual(await ids('q=%25'), [4]);
  assert.deepEqual(await ids('q=nobody'), []);
  assert.deepEqual(await ids('q='), [4, 3, 2, 1]);
});

test('combines the search with status and paging', async () => {
  assert.deepEqual(await ids('q=ada&status=shipped'), [3]);
  assert.deepEqual(await ids('q=ada&before=3'), [1]);
});
