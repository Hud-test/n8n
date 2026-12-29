import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApi } from './helpers.ts';

const { call } = await startApi();

for (let i = 0; i < 5; i++) {
  await call('POST', '/orders', { customer: `Customer ${i}`, items: [{ productId: 1, quantity: 1 }] });
}
await call('PATCH', '/orders/2', { status: 'shipped' });
await call('PATCH', '/orders/4', { status: 'shipped' });
const ids = async (query: string) => (await call('GET', `/orders${query}`)).body.map((o: any) => o.id);

test('pages through the orders, newest first', async () => {
  assert.deepEqual(await ids(''), [5, 4, 3, 2, 1]);
  assert.deepEqual(await ids('?limit=2'), [5, 4]);
  assert.deepEqual(await ids('?limit=2&before=4'), [3, 2]);
  assert.deepEqual(await ids('?before=1'), []);
});

test('filters by status, also with paging', async () => {
  assert.deepEqual(await ids('?status=shipped'), [4, 2]);
  assert.deepEqual(await ids('?status=shipped&before=4'), [2]);
});

test('rejects invalid values', async () => {
  for (const query of ['?status=lost', '?status=shipped&status=pending', '?limit=0', '?limit=101', '?limit=x', '?before=0', '?before=x']) {
    assert.equal((await call('GET', `/orders${query}`)).status, 400, query);
  }
});
