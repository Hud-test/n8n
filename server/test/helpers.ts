import type { AddressInfo } from 'node:net';
import { after } from 'node:test';
import { createApp } from '../src/app.ts';
import { openDb } from '../src/db.ts';

/** Starts the API with an empty in-memory database. It stops after the tests in the file. */
export async function startApi() {
  const db = openDb(':memory:');
  const server = createApp(db).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  after(() => server.close());
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  async function call(method: string, path: string, body?: unknown) {
    const res = await fetch(`${base}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, headers: res.headers, body: (await res.json()) as any };
  }
  return { base, call, db };
}
