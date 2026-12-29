import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApi } from './helpers.ts';

const { base } = await startApi();

const request = (id?: string) =>
  fetch(`${base}/api/products/999`, { headers: id === undefined ? {} : { 'X-Request-Id': id } });

test('each response has its own request ID, also in the error body', async () => {
  const [first, second] = await Promise.all([request(), request()]);
  const id = first.headers.get('x-request-id');
  assert.ok(id);
  assert.notEqual(id, second.headers.get('x-request-id'));
  assert.equal(((await first.json()) as any).requestId, id);
});

test('keeps a valid ID from the caller and replaces an invalid one', async () => {
  assert.equal((await request('trace-42')).headers.get('x-request-id'), 'trace-42');
  assert.notEqual((await request('not valid!')).headers.get('x-request-id'), 'not valid!');
});
