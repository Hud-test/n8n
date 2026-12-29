import type { DatabaseSync } from 'node:sqlite';
import type { Express } from 'express';
import { HttpError } from './app.ts';
import { MAX_REVIEWS } from './db.ts';

function text(value: unknown, name: string, max: number) {
  const result = typeof value === 'string' ? value.trim() : '';
  if (!result || result.length > max) throw new HttpError(400, `${name} must have 1 to ${max} characters`);
  return result;
}

export function addReviewRoutes(app: Express, db: DatabaseSync) {
  const checkProduct = (id: number) => {
    if (!db.prepare('SELECT 1 FROM products WHERE id = ?').get(id)) throw new HttpError(404, 'Product not found');
  };

  app.get('/api/products/:id/reviews', (req, res) => {
    const id = Number(req.params.id);
    checkProduct(id);
    const summary = db
      .prepare('SELECT count(*) AS count, round(avg(rating), 1) AS average FROM reviews WHERE product_id = ?')
      .get(id);
    const reviews = db
      .prepare('SELECT id, author, rating, comment, created_at FROM reviews WHERE product_id = ? ORDER BY id DESC LIMIT 20')
      .all(id);
    res.json({ ...summary, reviews });
  });

  app.post('/api/products/:id/reviews', (req, res) => {
    const id = Number(req.params.id);
    checkProduct(id);
    const author = text(req.body?.author, 'author', 60);
    const comment = text(req.body?.comment, 'comment', 500);
    const rating = req.body.rating;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new HttpError(400, 'rating must be a whole number from 1 to 5');
    }
    const review = db
      .prepare(
        `INSERT INTO reviews (product_id, author, rating, comment, created_at) VALUES (?, ?, ?, ?, ?)
         RETURNING id, author, rating, comment, created_at`,
      )
      .get(id, author, rating, comment, new Date().toISOString());
    db.prepare(
      `DELETE FROM reviews WHERE product_id = ? AND id NOT IN
       (SELECT id FROM reviews WHERE product_id = ? ORDER BY id DESC LIMIT ?)`,
    ).run(id, id, MAX_REVIEWS);
    res.status(201).json(review);
  });
}
