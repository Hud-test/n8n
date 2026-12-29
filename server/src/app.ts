import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { setTimeout as sleep } from 'node:timers/promises';
import express, { type ErrorRequestHandler } from 'express';
import { MAX_ORDERS } from './db.ts';

export const STATUSES = ['pending', 'shipped', 'delivered', 'cancelled'];

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function parseItems(value: unknown): Map<number, number> {
  if (!Array.isArray(value) || value.length === 0 || value.length > 20) {
    throw new HttpError(400, 'items must be a list of 1 to 20 entries');
  }
  const items = new Map<number, number>();
  for (const item of value) {
    const { productId, quantity } = item ?? {};
    if (!Number.isInteger(productId)) throw new HttpError(400, 'productId must be a whole number');
    const total = (items.get(productId) ?? 0) + quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || total > 99) {
      throw new HttpError(400, 'quantity must be a whole number from 1 to 99');
    }
    items.set(productId, total);
  }
  return items;
}

export function createApp(db: DatabaseSync, options: { webDir?: string; log?: boolean } = {}) {
  const app = express();
  app.disable('x-powered-by');

  if (options.log) {
    app.use((req, res, next) => {
      const start = performance.now();
      const path = req.path;
      res.on('finish', () => {
        const ms = Math.round(performance.now() - start);
        console.log(JSON.stringify({ time: new Date().toISOString(), method: req.method, path, status: res.statusCode, ms }));
      });
      next();
    });
  }
  app.use(express.json({ limit: '10kb' }));

  const getOrder = (id: number) => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) throw new HttpError(404, 'Order not found');
    const items = db
      .prepare(
        `SELECT i.product_id, p.name, p.emoji, i.quantity, i.price_cents
         FROM order_items i JOIN products p ON p.id = i.product_id WHERE i.order_id = ?`,
      )
      .all(id);
    return { ...order, items };
  };

  app.get('/api/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
  });

  app.get('/api/products', (req, res) => {
    const search = typeof req.query.q === 'string' ? req.query.q : '';
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    res.json(
      db
        .prepare(
          `SELECT * FROM products
           WHERE instr(lower(name), lower(?)) > 0 AND (? = '' OR category = ?) ORDER BY name`,
        )
        .all(search, category, category),
    );
  });

  app.get('/api/products/:id', (req, res) => {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));
    if (!product) throw new HttpError(404, 'Product not found');
    res.json(product);
  });

  app.get('/api/orders', (_req, res) => {
    res.json(db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 50').all());
  });

  app.get('/api/orders/:id', (req, res) => {
    res.json(getOrder(Number(req.params.id)));
  });

  app.post('/api/orders', (req, res) => {
    const customer = typeof req.body?.customer === 'string' ? req.body.customer.trim() : '';
    if (!customer || customer.length > 60) throw new HttpError(400, 'customer must have 1 to 60 characters');

    let total = 0;
    const lines: [productId: number, quantity: number, price: number][] = [];
    for (const [productId, quantity] of parseItems(req.body.items)) {
      const product = db.prepare('SELECT price_cents FROM products WHERE id = ?').get(productId);
      if (!product) throw new HttpError(400, `Product ${productId} does not exist`);
      const price = product.price_cents as number;
      total += price * quantity;
      lines.push([productId, quantity, price]);
    }

    db.exec('BEGIN');
    try {
      const { lastInsertRowid } = db
        .prepare('INSERT INTO orders (customer, total_cents, created_at) VALUES (?, ?, ?)')
        .run(customer, total, new Date().toISOString());
      const id = Number(lastInsertRowid);
      const insert = db.prepare('INSERT INTO order_items VALUES (?, ?, ?, ?)');
      for (const line of lines) insert.run(id, ...line);
      db.prepare('DELETE FROM orders WHERE id <= ?').run(id - MAX_ORDERS);
      db.exec('COMMIT');
      res.status(201).json(getOrder(id));
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK');
      throw error;
    }
  });

  app.patch('/api/orders/:id', (req, res) => {
    const status = req.body?.status;
    if (!STATUSES.includes(status)) throw new HttpError(400, `status must be one of: ${STATUSES.join(', ')}`);
    const id = Number(req.params.id);
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    res.json(getOrder(id));
  });

  app.get('/api/stats', (_req, res) => {
    const totals = db
      .prepare(
        `SELECT count(*) AS orders, coalesce(sum(total_cents), 0) AS revenue_cents
         FROM orders WHERE status != 'cancelled'`,
      )
      .get();
    const byStatus = db.prepare('SELECT status, count(*) AS count FROM orders GROUP BY status ORDER BY count DESC').all();
    const topProducts = db
      .prepare(
        `SELECT p.id, p.name, p.emoji, sum(i.quantity) AS sold
         FROM order_items i JOIN products p ON p.id = i.product_id JOIN orders o ON o.id = i.order_id
         WHERE o.status != 'cancelled' GROUP BY p.id ORDER BY sold DESC, p.name LIMIT 5`,
      )
      .all();
    res.json({ ...totals, byStatus, topProducts });
  });

  app.get('/api/stats/daily', (req, res) => {
    const days = Number(req.query.days ?? 14);
    if (!Number.isInteger(days) || days < 1 || days > 90) throw new HttpError(400, 'days must be from 1 to 90');
    const today = Date.now();
    const dates = Array.from({ length: days }, (_, i) =>
      new Date(today - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10),
    );
    const rows = db
      .prepare(
        `SELECT substr(created_at, 1, 10) AS date, count(*) AS orders, sum(total_cents) AS revenue_cents
         FROM orders WHERE status != 'cancelled' AND created_at >= ? GROUP BY date`,
      )
      .all(dates[0]);
    const byDate = new Map(rows.map((row) => [row.date, row]));
    res.json(dates.map((date) => byDate.get(date) ?? { date, orders: 0, revenue_cents: 0 }));
  });

  // These two endpoints are slow and broken on purpose, to give developer tools something to find.
  app.get('/api/lab/slow', async (req, res) => {
    const ms = Math.min(Math.max(Number(req.query.ms) || 1000, 0), 5000);
    await sleep(ms);
    res.json({ waitedMs: ms });
  });

  app.get('/api/lab/error', () => {
    const order = undefined as unknown as { customer: { name: string } };
    return order.customer.name;
  });

  app.use('/api', () => {
    throw new HttpError(404, 'No such endpoint');
  });

  const { webDir } = options;
  if (webDir && existsSync(webDir)) {
    app.use(express.static(webDir));
    app.get('/{*path}', (_req, res) => res.sendFile(join(webDir, 'index.html')));
  }

  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = error.status ?? 500;
    if (status >= 500) console.error(error);
    res.status(status).json({ error: status >= 500 ? 'Internal server error' : error.message });
  };
  app.use(onError);
  return app;
}
