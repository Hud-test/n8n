import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApi } from './helpers.ts';

const { call } = await startApi();

test('lists the categories with product counts', async () => {
  assert.deepEqual((await call('GET', '/categories')).body, [
    { name: 'Fun', products: 3 },
    { name: 'Kitchen', products: 3 },
    { name: 'Office', products: 3 },
    { name: 'Outdoor', products: 3 },
  ]);
});
