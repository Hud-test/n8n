import { join } from 'node:path';
import { createApp } from './app.ts';
import { openDb } from './db.ts';

const port = Number(process.env.PORT ?? 3000);
const db = openDb(process.env.DB_PATH ?? 'data/shop.db');
const app = createApp(db, { webDir: join(import.meta.dirname, '../web'), log: true });

const server = app.listen(port, '0.0.0.0', (error) => {
  if (error) throw error;
  console.log(`Listening on port ${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
    server.closeIdleConnections();
  });
}
