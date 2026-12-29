import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const PRODUCTS: [name: string, category: string, priceCents: number, emoji: string, description: string][] = [
  ['Espresso Cup', 'Kitchen', 1200, '☕', 'A small stoneware cup for a short, strong coffee.'],
  ['Chef Knife', 'Kitchen', 6400, '🔪', 'A 20 cm steel blade that keeps its edge.'],
  ['Cast Iron Pan', 'Kitchen', 4800, '🍳', 'Heavy, simple, and good for decades.'],
  ['Desk Lamp', 'Office', 3900, '💡', 'Warm light with three brightness levels.'],
  ['Notebook', 'Office', 900, '📓', '120 dotted pages that lie flat.'],
  ['Mechanical Keyboard', 'Office', 11900, '⌨️', 'Compact layout with quiet switches.'],
  ['Camping Tent', 'Outdoor', 15900, '⛺', 'Room for two, packed in five minutes.'],
  ['Water Bottle', 'Outdoor', 2200, '🧴', 'Keeps drinks cold for a full day.'],
  ['Trail Backpack', 'Outdoor', 8900, '🎒', '28 litres with a rain cover.'],
  ['Board Game', 'Fun', 3400, '🎲', 'Easy to learn, for two to five players.'],
  ['Puzzle', 'Fun', 1900, '🧩', '1000 pieces and one missing edge, probably.'],
  ['Kite', 'Fun', 2600, '🪁', 'Flies well in light wind.'],
];

/** Each product keeps only its newest reviews, for the same reason as the limit on orders. */
export const MAX_REVIEWS = 200;

/** The API is public, so old orders are removed to keep the database small. */
export const MAX_ORDERS = 5000;

export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
      price_cents INTEGER NOT NULL, emoji TEXT NOT NULL, description TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT, customer TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', total_cents INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS orders_by_status ON orders (status, id);
    CREATE TABLE IF NOT EXISTS order_items (
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL, price_cents INTEGER NOT NULL,
      PRIMARY KEY (order_id, product_id)
    );
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL REFERENCES products(id),
      author TEXT NOT NULL, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS reviews_by_product ON reviews (product_id, id);
  `);
  const { n } = db.prepare('SELECT count(*) AS n FROM products').get() as { n: number };
  if (n === 0) {
    const insert = db.prepare(
      'INSERT INTO products (name, category, price_cents, emoji, description) VALUES (?, ?, ?, ?, ?)',
    );
    for (const product of PRODUCTS) insert.run(...product);
  }
  addDiscounts(db);
  return db;
}

/** Adds discount codes. It also upgrades databases that were made before discounts existed. */
function addDiscounts(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS discounts (code TEXT PRIMARY KEY, percent INTEGER NOT NULL);
    INSERT OR IGNORE INTO discounts VALUES ('WELCOME10', 10), ('SUMMER25', 25);
  `);
  const columns = db.prepare('PRAGMA table_info(orders)').all().map((column) => column.name);
  if (!columns.includes('discount_code')) db.exec('ALTER TABLE orders ADD COLUMN discount_code TEXT');
  if (!columns.includes('discount_cents')) {
    db.exec('ALTER TABLE orders ADD COLUMN discount_cents INTEGER NOT NULL DEFAULT 0');
  }
}
