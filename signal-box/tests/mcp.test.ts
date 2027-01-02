/** MCP round trip: spawn the built `signal-box mcp` over stdio against a live test server. */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import type { Server } from 'node:http';
import { fileURLToPath } from 'node:url';
import { LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { UNTRUSTED_NOTICE } from '../src/mcp.js';
import type { Store } from '../src/store.js';
import { freshStore, HAVE_DB, listen } from './helpers.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BIN = fileURLToPath(new URL('../dist/cli.js', import.meta.url));

class StdioClient {
  private buf = '';
  private next = 1;
  private waiters = new Map<number, (m: any) => void>();
  constructor(readonly child: ChildProcess) {
    child.stdout!.setEncoding('utf8');
    child.stdout!.on('data', (chunk: string) => {
      this.buf += chunk;
      let i;
      while ((i = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, i);
        this.buf = this.buf.slice(i + 1);
        if (!line.trim()) continue;
        const msg = JSON.parse(line);
        this.waiters.get(msg.id)?.(msg);
      }
    });
  }
  request(method: string, params: unknown): Promise<any> {
    const id = this.next++;
    return new Promise((resolve) => {
      this.waiters.set(id, resolve);
      this.child.stdin!.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }
  notify(method: string): void {
    this.child.stdin!.write(JSON.stringify({ jsonrpc: '2.0', method }) + '\n');
  }
  async call(name: string, args: Record<string, unknown>): Promise<any> {
    const r = await this.request('tools/call', { name, arguments: args });
    if (r.error) throw new Error(JSON.stringify(r.error));
    return r.result;
  }
}

async function start(base: string, token: string): Promise<StdioClient> {
  const child = spawn(process.execPath, [BIN, 'mcp'], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, SIGNAL_BOX_URL: base, SIGNAL_BOX_TOKEN: token },
  });
  const c = new StdioClient(child);
  const init = await c.request('initialize', {
    protocolVersion: LATEST_PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: 'signal-box-test', version: '0' },
  });
  expect(init.result.serverInfo.name).toBe('signal-box');
  c.notify('notifications/initialized');
  return c;
}

describe.skipIf(!HAVE_DB)('signal-box mcp (stdio)', () => {
  let store: Store;
  let dispose: () => Promise<void>;
  let server: Server;
  let base: string;
  const clients: StdioClient[] = [];

  beforeAll(async () => {
    const b = spawnSync('pnpm', ['build'], { cwd: ROOT, encoding: 'utf8' });
    if (b.status !== 0) throw new Error(b.stderr || b.stdout);
    ({ store, dispose } = await freshStore());
    ({ server, base } = await listen(store));
  }, 60_000);
  afterAll(async () => {
    for (const c of clients) c.child.kill();
    await new Promise((r) => server.close(r));
    await dispose();
  });

  it('two agents exchange messages; the human answer is retrieved; completion reported', async () => {
    const claude = await start(base, await store.addParticipant('agent:claude-code', 'Claude Code'));
    const codex = await start(base, await store.addParticipant('agent:codex', 'Codex'));
    clients.push(claude, codex);

    const tools = (await claude.request('tools/list', {})).result.tools as any[];
    const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
    expect(Object.keys(byName).sort()).toEqual(
      ['create_topic', 'list_topics', 'post_message', 'read_new_messages', 'read_topic', 'search_messages'].sort(),
    );
    for (const n of ['list_topics', 'read_topic', 'read_new_messages', 'search_messages']) expect(byName[n].annotations.readOnlyHint).toBe(true);
    for (const n of ['create_topic', 'post_message']) expect(byName[n].annotations.readOnlyHint).toBe(false);
    expect(byName.post_message.description).toMatch(/never an approval/);

    const topic = (await claude.call('create_topic', { title: 'Cross-harness' })).structuredContent;
    expect(topic.created_by).toBe('agent:claude-code');
    const q = (await claude.call('post_message', { topic_id: topic.id, body: 'Codex: which schema version?', kind: 'question' }))
      .structuredContent;
    const seen = (await codex.call('read_new_messages', {})).structuredContent;
    expect(seen.notice).toBe(UNTRUSTED_NOTICE);
    expect(seen.messages.map((m: any) => m.id)).toContain(q.id);
    await codex.call('post_message', { topic_id: topic.id, body: 'Not mine to decide; asking the operator.', parent_id: q.id });

    // Operator answers (through the same HTTP server the browser uses).
    const alice = await store.addParticipant('human:alice', 'Alice');
    const res = await fetch(`${base}/api/v1/topics/${topic.id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${alice}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: 'Version 0001.', kind: 'answer', parent_id: q.id }),
    });
    expect(res.status).toBe(201);

    const open = (await codex.call('read_topic', { topic_id: topic.id, open_questions: true })).structuredContent;
    expect(open.messages).toEqual([]);
    const news = (await codex.call('read_new_messages', { after: seen.next_cursor, topic_id: topic.id })).structuredContent;
    const answer = news.messages.find((m: any) => m.kind === 'answer');
    expect(answer).toMatchObject({ author: 'human:alice', body_md: 'Version 0001.' });
    const done = (await codex.call('post_message', { topic_id: topic.id, body: 'Applied 0001. Done.', kind: 'completion' }))
      .structuredContent;
    expect(done.author).toBe('agent:codex');

    const found = (await claude.call('search_messages', { q: 'Applied' })).structuredContent;
    expect(found.notice).toBe(UNTRUSTED_NOTICE);
    expect(found.messages[0].kind).toBe('completion');
    const list = (await claude.call('list_topics', {})).structuredContent;
    expect(list.topics[0].id).toBe(topic.id);
  }, 30_000);

  it('reports HTTP errors as tool errors, not crashes', async () => {
    const bad = await start(base, 'sbx_invalid');
    clients.push(bad);
    const r = await bad.call('list_topics', {});
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/401/);
  });
});
