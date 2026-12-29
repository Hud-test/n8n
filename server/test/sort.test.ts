import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApi } from './helpers.ts';

const { call } = await startApi();

test('sorts products by price', async () => {
  const prices = async (sort: string) =>
    (await call('GET', `/products?sort=${sort}`)).body.map((p: any) => p.price_cents);
  const ascending = await prices('price-asc');
  assert.deepEqual(ascending, [...ascending].sort((a, b) => a - b));
  assert.deepEqual(await prices('price-desc'), [...ascending].reverse());
});

test('rejects an unknown sort', async () => {
  for (const sort of ['id', 'constructor']) {
    assert.equal((await call('GET', `/products?sort=${sort}`)).status, 400);
  }
});
