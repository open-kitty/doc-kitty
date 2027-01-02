#!/usr/bin/env node
/**
 * signal-box serve [--port N] | mcp | migrate | participant add <id> --display <name>
 * Exit codes: 0 ok, 1 runtime failure, 2 usage/config error. In `mcp` mode
 * STDOUT is reserved for the MCP protocol; diagnostics go to stderr.
 */
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ConfigError, clientConfig, databaseUrl, port as resolvePort } from './config.js';
import { createApp } from './http.js';
import { httpClient, serveMcp } from './mcp.js';
import { Store } from './store.js';

const USAGE = `Usage:
  signal-box migrate                                   apply database migrations
  signal-box participant add <id> --display <name>     mint a token (printed once)
  signal-box serve [--port <n>]                        HTTP API + browser UI on 127.0.0.1
  signal-box mcp                                       stdio MCP server for one participant

Environment: SIGNAL_BOX_DATABASE_URL (migrate/participant/serve), SIGNAL_BOX_PORT,
SIGNAL_BOX_URL + SIGNAL_BOX_TOKEN or SIGNAL_BOX_TOKEN_FILE (mcp).`;

function version(): string {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version?: string };
  return pkg.version ?? '0.0.0';
}

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const v = args[i + 1];
  if (v === undefined) throw new ConfigError(`${name} needs a value`);
  return v;
}

export async function main(args: string[]): Promise<number> {
  const [cmd, ...rest] = args;
  try {
    if (!cmd || cmd === '--help' || cmd === 'help') {
      process.stdout.write(USAGE + '\n');
      return cmd ? 0 : 2;
    }
    if (cmd === 'mcp') {
      const { url, token } = clientConfig();
      await serveMcp(httpClient(url, token), version());
      return 0;
    }
    if (cmd === 'migrate') {
      const store = new Store(databaseUrl());
      try {
        const applied = await store.migrate();
        process.stderr.write(applied.length ? `applied migrations: ${applied.join(', ')}\n` : 'schema up to date\n');
      } finally {
        await store.close();
      }
      return 0;
    }
    if (cmd === 'participant' && rest[0] === 'add') {
      const id = rest[1];
      const display = flag(rest, '--display');
      if (!id || !display) throw new ConfigError('participant add <id> --display <name>');
      const store = new Store(databaseUrl());
      try {
        const token = await store.addParticipant(id, display);
        process.stderr.write(`participant ${id} created; the token below is shown only once:\n`);
        process.stdout.write(token + '\n');
      } finally {
        await store.close();
      }
      return 0;
    }
    if (cmd === 'serve') {
      const store = new Store(databaseUrl());
      await store.migrate();
      const p = resolvePort(process.env, flag(rest, '--port'));
      const server = createApp(store);
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(p, process.env.SIGNAL_BOX_BIND ?? '127.0.0.1', () => resolve());
      });
      const addr = server.address();
      process.stderr.write(`signal-box listening on http://${process.env.SIGNAL_BOX_BIND ?? '127.0.0.1'}:${typeof addr === 'object' && addr ? addr.port : p}\n`);
      await new Promise<void>((resolve) => {
        const stop = () => server.close(() => void store.close().then(resolve));
        process.once('SIGINT', stop);
        process.once('SIGTERM', stop);
      });
      return 0;
    }
    throw new ConfigError(`unknown command: ${args.join(' ')}`);
  } catch (error) {
    if (error instanceof ConfigError) {
      process.stderr.write(`signal-box: ${error.message}\n\n${USAGE}\n`);
      return 2;
    }
    process.stderr.write(`signal-box: ${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}

const entry = process.argv[1] ? realpathSync(process.argv[1]) : '';
if (entry === fileURLToPath(import.meta.url)) {
  void main(process.argv.slice(2)).then((code) => process.exit(code));
}
