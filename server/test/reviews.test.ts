import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_REVIEWS } from '../src/db.ts';
import { startApi } from './helpers.ts';

const { call, db } = await startApi();
const review = { author: ' Ada ', rating: 5, comment: 'Nice cup' };

test('adds reviews and calculates the average', async () => {
  const path = '/products/1/reviews';
  assert.deepEqual((await call('GET', path)).body, { count: 0, average: null, reviews: [] });
  const created = await call('POST', path, review);
  assert.equal(created.status, 201);
  assert.equal(created.body.author, 'Ada');
  await call('POST', path, { ...review, rating: 2 });

  const list = (await call('GET', path)).body;
  assert.equal(list.average, 3.5);
  assert.deepEqual(list.reviews.map((r: any) => r.rating), [2, 5]);
  assert.equal((await call('GET', '/products/2/reviews')).body.count, 0);
});

test('rejects invalid reviews and unknown products', async () => {
  for (const change of [{ author: '' }, { comment: ' ' }, { comment: 'x'.repeat(501) }, { rating: 0 }, { rating: 6 }, { rating: 4.5 }, { rating: '5' }]) {
    assert.equal((await call('POST', '/products/1/reviews', { ...review, ...change })).status, 400, JSON.stringify(change));
  }
  assert.equal((await call('POST', '/products/1/reviews')).status, 400);
  assert.equal((await call('POST', '/products/999/reviews', review)).status, 404);
  assert.equal((await call('GET', '/products/999/reviews')).status, 404);
});

test('keeps only the newest reviews of a product', async () => {
  const insert = db.prepare("INSERT INTO reviews (product_id, author, rating, comment, created_at) VALUES (3, 'Ada', 3, 'x', '')");
  for (let i = 0; i < MAX_REVIEWS; i++) insert.run();
  await call('POST', '/products/3/reviews', review);
  const list = (await call('GET', '/products/3/reviews')).body;
  assert.equal(list.count, MAX_REVIEWS);
  assert.equal(list.reviews[0].comment, 'Nice cup');
});
