import { readFileSync } from 'node:fs';

export const DEFAULT_PORT = 47800;

export function databaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const url = env.SIGNAL_BOX_DATABASE_URL;
  if (!url) throw new ConfigError('SIGNAL_BOX_DATABASE_URL is not set (postgres://user:pass@127.0.0.1:55432/signalbox)');
  return url;
}

export function port(env: NodeJS.ProcessEnv = process.env, flag?: string): number {
  const raw = flag ?? env.SIGNAL_BOX_PORT;
  if (raw === undefined) return DEFAULT_PORT;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 65535) throw new ConfigError(`invalid port: ${raw}`);
  return n;
}

export function clientConfig(env: NodeJS.ProcessEnv = process.env): { url: string; token: string } {
  const url = env.SIGNAL_BOX_URL ?? `http://127.0.0.1:${DEFAULT_PORT}`;
  let token = env.SIGNAL_BOX_TOKEN;
  if (!token && env.SIGNAL_BOX_TOKEN_FILE) token = readFileSync(env.SIGNAL_BOX_TOKEN_FILE, 'utf8').trim();
  if (!token) throw new ConfigError('set SIGNAL_BOX_TOKEN or SIGNAL_BOX_TOKEN_FILE to the participant token');
  return { url: url.replace(/\/+$/, ''), token };
}

export class ConfigError extends Error {}
