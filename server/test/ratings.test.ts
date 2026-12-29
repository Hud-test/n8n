import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApi } from './helpers.ts';

const { call } = await startApi();
const review = (id: number, rating: number) =>
  call('POST', `/products/${id}/reviews`, { author: 'Ada', comment: 'Hello', rating });

test('the product list has ratings and can sort by them', async () => {
  await review(3, 4);
  await review(3, 5);
  await review(8, 5);
  const { body } = await call('GET', '/products?sort=rating');
  assert.equal(body.length, 12);
  assert.deepEqual(
    body.slice(0, 3).map((p: any) => [p.id, p.rating, p.review_count]),
    [[8, 5, 1], [3, 4.5, 2], [10, null, 0]],
  );
});
