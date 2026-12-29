import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApi } from './helpers.ts';

const { call } = await startApi();

test('API responses are not cached or sniffed', async () => {
  for (const path of ['/products', '/products/999']) {
    const { headers } = await call('GET', path);
    assert.equal(headers.get('cache-control'), 'no-store');
    assert.equal(headers.get('x-content-type-options'), 'nosniff');
  }
});
