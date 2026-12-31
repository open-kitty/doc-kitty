/**
 * Protocol-revision negotiation at the stdio boundary (#408).
 *
 * The real binary (`node dist/cli.js`) is spawned and spoken to in raw
 * newline-delimited JSON-RPC, the way a client on each protocol era opens a
 * connection. The 2026-07-28 messages are the ones the official
 * `@modelcontextprotocol/client` 2.4.0 sends in `pin: '2026-07-28'` mode
 * (captured from its wire): a `server/discover` probe and then requests that
 * carry the per-request `_meta` envelope. No client package is added to the
 * closure (NFR-003).
 *
 * The 2025-era `initialize` stays negotiated by the SDK's legacy rules: a
 * client that sends `initialize` gets a 2025-era revision back, because the
 * 2026-07-28 revision is not negotiated through `initialize`.
 */
import { spawn } from 'node:child_process';
import type { ChildProcessByStdio } from 'node:child_process';
import path from 'node:path';
import type { Readable, Writable } from 'node:stream';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CORPUS_FIXTURES, MCP_BIN, ensureMcpDistBuilt } from '../perf/perf-helpers.js';

const MODERN = '2026-07-28';
const FIXTURE = path.join(CORPUS_FIXTURES, 'example');

interface WireReply {
  id: string | number;
  result?: Record<string, unknown>;
  error?: { code: number; message: string; data?: unknown };
}

/** A raw stdio peer: send JSON-RPC lines, await id-correlated replies. */
class RawStdioPeer {
  readonly child: ChildProcessByStdio<Writable, Readable, Readable>;
  readonly exited: Promise<number | null>;
  readonly stderr: string[] = [];
  private buffer = '';
  private readonly waiting = new Map<string | number, (reply: WireReply) => void>();

  constructor(args: readonly string[]) {
    this.child = spawn(process.execPath, [MCP_BIN, ...args], { stdio: ['pipe', 'pipe', 'pipe'] });
    this.child.stdout.on('data', (chunk: Buffer | string) => this.onData(String(chunk)));
    this.child.stderr.on('data', (chunk: Buffer | string) => this.stderr.push(String(chunk)));
    this.exited = new Promise((resolve) => this.child.on('exit', (code) => resolve(code)));
  }

  request(id: string | number, method: string, params: Record<string, unknown>): Promise<WireReply> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`no reply to ${method} within 4 s`)), 4_000);
      this.waiting.set(id, (reply) => {
        clearTimeout(timer);
        resolve(reply);
      });
      this.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
    });
  }

  notify(method: string, params?: Record<string, unknown>): void {
    this.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method, ...(params ? { params } : {}) })}\n`);
  }

  /** Close stdin (the stdio binding's clean shutdown) and await the exit code. */
  async close(): Promise<number | null> {
    this.child.stdin.end();
    return this.exited;
  }

  private onData(chunk: string): void {
    this.buffer += chunk;
    let newline: number;
    while ((newline = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, newline).trim();
      this.buffer = this.buffer.slice(newline + 1);
      if (line.length === 0) continue;
      const message = JSON.parse(line) as Partial<WireReply>;
      if (message.id === undefined) continue; // notifications
      this.waiting.get(message.id)?.(message as WireReply);
      this.waiting.delete(message.id);
    }
  }
}

/** The per-request envelope a 2026-07-28 client attaches to every request. */
function envelope(version: string): Record<string, unknown> {
  return {
    _meta: {
      'io.modelcontextprotocol/protocolVersion': version,
      'io.modelcontextprotocol/clientInfo': { name: 'doc-kitty-mcp negotiation tests', version: '0.0.0' },
      'io.modelcontextprotocol/clientCapabilities': {},
    },
  };
}

describe('protocol-revision negotiation over stdio (#408)', () => {
  let peer: RawStdioPeer | undefined;

  beforeAll(() => {
    ensureMcpDistBuilt();
  }, 120_000);

  afterEach(async () => {
    if (peer !== undefined && peer.child.exitCode === null) await peer.close();
    peer = undefined;
  });

  it('answers server/discover offering 2026-07-28', async () => {
    peer = new RawStdioPeer(['--dir', FIXTURE]);
    const reply = await peer.request('discover-1', 'server/discover', envelope(MODERN));
    expect(reply.error).toBeUndefined();
    expect(reply.result?.supportedVersions).toContain(MODERN);
    expect(reply.result?.capabilities).toMatchObject({ tools: {}, resources: {} });
    expect(reply.result?.instructions).toContain('Read-only access to the published pages');
  });

  it('serves tools on 2026-07-28 after the discover probe', async () => {
    peer = new RawStdioPeer(['--dir', FIXTURE]);
    await peer.request('discover-1', 'server/discover', envelope(MODERN));
    const list = await peer.request(2, 'tools/list', envelope(MODERN));
    expect(list.error).toBeUndefined();
    const names = (list.result?.tools as Array<{ name: string }>).map((tool) => tool.name);
    expect(names).toEqual(['get_site_info', 'list_pages', 'get_page', 'search_pages', 'list_scenarios']);

    const call = await peer.request(3, 'tools/call', { name: 'get_site_info', arguments: {}, ...envelope(MODERN) });
    expect(call.error).toBeUndefined();
    expect(call.result?.isError).not.toBe(true);
    expect(call.result?.structuredContent).toMatchObject({ siteTitle: expect.any(String), pageCount: expect.any(Number) });
    // Served on the 2026-07-28 wire, not answered by a 2025-era instance that ignores the envelope.
    expect(call.result?.resultType).toBe('complete');
    expect(call.result?._meta).toMatchObject({ 'io.modelcontextprotocol/serverInfo': { name: 'doc-kitty-mcp' } });
  });

  it('names the supported revision when a client claims one the server cannot serve', async () => {
    peer = new RawStdioPeer(['--dir', FIXTURE]);
    const reply = await peer.request('discover-1', 'server/discover', envelope('2099-01-01'));
    expect(reply.result).toBeUndefined();
    expect(reply.error?.message).toMatch(/protocol version/i);
    expect(JSON.stringify(reply.error?.data)).toContain(MODERN);
    expect(await peer.close()).toBe(0);
    expect(peer.stderr.join('')).toMatch(/^doc-kitty-mcp: UNSUPPORTED_CLIENT_REVISION: /m);
  });

  it('keeps serving a 2025-era client that opens with initialize', async () => {
    peer = new RawStdioPeer(['--dir', FIXTURE]);
    const init = await peer.request(1, 'initialize', {
      protocolVersion: '2025-11-25',
      capabilities: {},
      clientInfo: { name: 'doc-kitty-mcp negotiation tests', version: '0.0.0' },
    });
    expect(init.result?.protocolVersion).toBe('2025-11-25');
    peer.notify('notifications/initialized');
    const call = await peer.request(2, 'tools/call', { name: 'get_site_info', arguments: {} });
    expect(call.result?.structuredContent).toMatchObject({ pageCount: expect.any(Number) });
  });

  it('exits 0 when the client closes stdin', async () => {
    peer = new RawStdioPeer(['--dir', FIXTURE]);
    await peer.request('discover-1', 'server/discover', envelope(MODERN));
    expect(await peer.close()).toBe(0);
  });
});
