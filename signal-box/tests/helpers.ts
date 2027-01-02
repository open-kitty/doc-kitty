import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import pg from 'pg';
import { createApp } from '../src/http.js';
import { Store } from '../src/store.js';

export const ADMIN_URL = process.env.SIGNAL_BOX_TEST_DATABASE_URL;
export const HAVE_DB = !!ADMIN_URL;
if (!HAVE_DB)
  console.warn(
    'signal-box: SIGNAL_BOX_TEST_DATABASE_URL is unset - database tests are SKIPPED. ' +
      'Start postgres (see README "Tests") and export it to run them.',
  );

/** A fresh, migrated database per test file; dropped by `dispose`. */
export async function freshStore(): Promise<{ store: Store; url: string; dispose: () => Promise<void> }> {
  const name = `sbx_test_${randomBytes(6).toString('hex')}`;
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  const u = new URL(ADMIN_URL!);
  u.pathname = `/${name}`;
  const store = new Store(u.toString());
  await store.migrate();
  return {
    store,
    url: u.toString(),
    dispose: async () => {
      await store.close();
      const a = new pg.Client({ connectionString: ADMIN_URL });
      await a.connect();
      await a.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await a.end();
    },
  };
}

export async function listen(store: Store): Promise<{ server: Server; base: string }> {
  const server = createApp(store);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  return { server, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

export function api(base: string, token: string) {
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await fetch(base + '/api/v1' + path, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: res.status, body: (await res.json()) as any };
  };
  return { get: (p: string) => call('GET', p), post: (p: string, b: unknown) => call('POST', p, b) };
}
