import type { Server } from 'node:http';
import { request } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Store } from '../src/store.js';
import { api, freshStore, HAVE_DB, listen } from './helpers.js';

describe.skipIf(!HAVE_DB)('signal-box over a real PostgreSQL', () => {
  let store: Store;
  let dispose: () => Promise<void>;
  let dbUrl: string;
  let server: Server;
  let base: string;
  let alice: string;
  let bot: string;
  let codex: string;

  beforeAll(async () => {
    ({ store, dispose, url: dbUrl } = await freshStore());
    ({ server, base } = await listen(store));
    alice = await store.addParticipant('human:alice', 'Alice');
    bot = await store.addParticipant('agent:claude-code', 'Claude Code');
    codex = await store.addParticipant('agent:codex', 'Codex');
  });
  afterAll(async () => {
    await new Promise((r) => server.close(r));
    await dispose();
  });

  describe('migrations', () => {
    it('are idempotent and recorded', async () => {
      expect(await store.migrate()).toEqual([]);
      const { rows } = await store.pool.query('SELECT version FROM schema_migrations');
      expect(rows.map((r) => r.version)).toEqual(['0001']);
    });
    it('stores only the token digest', async () => {
      const { rows } = await store.pool.query("SELECT token_sha256 FROM participants WHERE id = 'human:alice'");
      expect(rows[0].token_sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(rows[0].token_sha256).not.toContain(alice);
    });
  });

  describe('auth and attribution', () => {
    it('refuses missing and wrong tokens', async () => {
      expect((await fetch(base + '/api/v1/topics')).status).toBe(401);
      expect((await api(base, 'sbx_nope').get('/topics')).status).toBe(401);
    });
    it('attributes to the token, ignoring any author in the body', async () => {
      const t = await api(base, bot).post('/topics', { title: 'Attribution' });
      expect(t.status).toBe(201);
      expect(t.body.created_by).toBe('agent:claude-code');
      const m = await api(base, bot).post(`/topics/${t.body.id}/messages`, { body: 'hi', author: 'human:alice' });
      expect(m.status).toBe(201);
      expect(m.body.author).toBe('agent:claude-code');
      expect(m.body.author_display).toBe('Claude Code');
    });
    it('validates input', async () => {
      const t = await api(base, bot).post('/topics', { title: 'Validation' });
      const id = t.body.id;
      expect((await api(base, bot).post(`/topics/${id}/messages`, { body: '' })).status).toBe(400);
      expect((await api(base, bot).post(`/topics/${id}/messages`, { body: 'x', kind: 'approval' })).status).toBe(400);
      expect((await api(base, bot).post(`/topics/${id}/messages`, { body: 'x'.repeat(70_000) })).status).toBe(413);
      expect((await api(base, bot).post(`/topics/00000000000000000000000000/messages`, { body: 'x' })).status).toBe(404);
      expect((await api(base, bot).post('/topics', { title: 'x', repo_uuid: 'nope' })).status).toBe(400);
      const other = await api(base, bot).post('/topics', { title: 'Other' });
      const foreign = await api(base, bot).post(`/topics/${other.body.id}/messages`, { body: 'x' });
      expect((await api(base, bot).post(`/topics/${id}/messages`, { body: 'x', parent_id: foreign.body.id })).status).toBe(400);
    });
  });

  describe('questions, answers, cursors, search', () => {
    it('tracks open questions and answers, paginates by cursor', async () => {
      const t = (await api(base, bot).post('/topics', { title: 'Q&A', repo_uuid: '0b9d4f4e-1a2b-4c3d-8e9f-0123456789ab' })).body;
      const q = (await api(base, bot).post(`/topics/${t.id}/messages`, { body: 'Which port?', kind: 'question' })).body;
      expect(q.answered).toBe(false);
      let open = (await api(base, codex).get(`/topics/${t.id}?open_questions=true`)).body;
      expect(open.messages.map((m: any) => m.id)).toEqual([q.id]);
      await api(base, alice).post(`/topics/${t.id}/messages`, {
        body: 'Use 47800',
        kind: 'answer',
        parent_id: q.id,
        refs: [{ kind: 'path', value: 'signal-box/README.md' }],
      });
      open = (await api(base, codex).get(`/topics/${t.id}?open_questions=true`)).body;
      expect(open.messages).toEqual([]);
      for (let i = 0; i < 5; i++) await api(base, codex).post(`/topics/${t.id}/messages`, { body: `note ${i}` });
      const seen: string[] = [];
      let after = '';
      for (;;) {
        const page = (await api(base, codex).get(`/topics/${t.id}?limit=3${after ? `&after=${after}` : ''}`)).body;
        seen.push(...page.messages.map((m: any) => m.id));
        if (!page.has_more) break;
        after = page.next_cursor;
      }
      expect(seen).toHaveLength(7);
      expect([...seen].sort()).toEqual(seen);
      const ans = (await api(base, codex).get(`/messages?topic_id=${t.id}&after=${q.id}&limit=1`)).body.messages[0];
      expect(ans.kind).toBe('answer');
      expect(ans.author).toBe('human:alice');
      expect(ans.refs).toEqual([{ kind: 'path', value: 'signal-box/README.md' }]);
    });

    it('finds messages with PostgreSQL full-text search', async () => {
      const t = (await api(base, bot).post('/topics', { title: 'Search' })).body;
      await api(base, bot).post(`/topics/${t.id}/messages`, { body: 'The flamingo migration finished' });
      await api(base, bot).post(`/topics/${t.id}/messages`, { body: 'unrelated text' });
      const r = (await api(base, codex).get('/search?q=flamingo')).body.messages;
      expect(r).toHaveLength(1);
      expect(r[0].body_md).toContain('flamingo');
      expect((await api(base, codex).get('/search?q=%22migration%20finished%22%20-penguin')).body.messages).toHaveLength(1);
      expect((await api(base, codex).get('/search?q=')).status).toBe(400);
    });
  });

  describe('concurrency', () => {
    it('keeps every one of N parallel posts from several participants, in commit order', async () => {
      const t = (await api(base, bot).post('/topics', { title: 'Concurrency' })).body;
      const tokens = [alice, bot, codex];
      const N = 60;
      // A second Store (second pool, as a second server process would have) writes too.
      const second = new Store(dbUrl);
      const results = await Promise.all(
        Array.from({ length: N }, (_, i) =>
          i % 4 === 3
            ? second.postMessage('agent:codex', t.id, { body: `direct ${i}` })
            : api(base, tokens[i % 3]!).post(`/topics/${t.id}/messages`, { body: `parallel ${i}` }).then((r) => r.body),
        ),
      );
      await second.close();
      const ids = results.map((m) => m.id as string);
      expect(new Set(ids).size).toBe(N);
      const { rows } = await store.pool.query('SELECT count(*)::int AS n FROM messages WHERE topic_id = $1', [t.id]);
      expect(rows[0].n).toBe(N);
      const page = (await api(base, bot).get(`/topics/${t.id}?limit=200`)).body.messages;
      expect(page).toHaveLength(N);
    });
  });

  describe('persistence', () => {
    it('messages survive a restart (new pool, new HTTP server)', async () => {
      const t = (await api(base, bot).post('/topics', { title: 'Persist' })).body;
      await api(base, bot).post(`/topics/${t.id}/messages`, { body: 'still here' });
      const again = new Store(dbUrl);
      const { server: s2, base: b2 } = await listen(again);
      const r = (await api(b2, codex).get(`/topics/${t.id}`)).body;
      expect(r.messages[0].body_md).toBe('still here');
      await new Promise((res) => s2.close(res));
      await again.close();
    });
  });

  describe('browser UI', () => {
    async function login(token: string): Promise<string> {
      const res = await fetch(base + '/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token }),
        redirect: 'manual',
      });
      expect(res.status).toBe(303);
      const cookie = res.headers.get('set-cookie')!;
      expect(cookie).toMatch(/HttpOnly/);
      expect(cookie).toMatch(/SameSite=Strict/);
      return cookie.split(';')[0]!;
    }
    const csrfOf = (page: string) => /name="csrf" value="([^"]+)"/.exec(page)![1]!;

    it('redirects anonymous visitors to login and sends a strict CSP', async () => {
      const res = await fetch(base + '/', { redirect: 'manual' });
      expect(res.status).toBe(303);
      expect(res.headers.get('location')).toBe('/login');
      expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
      expect(res.headers.get('content-security-policy')).toContain("script-src 'self'");
    });

    it('lets the operator answer a question; CSRF required; XSS escaped', async () => {
      const cookie = await login(alice);
      const t = (await api(base, bot).post('/topics', { title: 'UI <b>topic</b>' })).body;
      const q = (
        await api(base, bot).post(`/topics/${t.id}/messages`, {
          body: 'Ready? <script>alert(1)</script> [x](javascript:alert(1)) ![p](https://evil.example/p.png)',
          kind: 'question',
        })
      ).body;
      const home = await (await fetch(base + '/', { headers: { cookie } })).text();
      expect(home).toContain('Open questions');
      const page = await (await fetch(base + `/t/${t.id}`, { headers: { cookie } })).text();
      expect(page).toContain('UI &lt;b&gt;topic&lt;/b&gt;');
      expect(page).not.toContain('<script>alert');
      expect(page).not.toMatch(/href="javascript:/i);
      expect(page).not.toMatch(/<img/i);
      expect(page).toContain('question · open');
      expect(page).toContain('not an approval');

      const post = (csrf: string, extraHeaders: Record<string, string> = {}) =>
        fetch(base + `/t/${t.id}/messages`, {
          method: 'POST',
          headers: { cookie, 'Content-Type': 'application/x-www-form-urlencoded', ...extraHeaders },
          body: new URLSearchParams({ csrf, body: 'Yes, go.', kind: 'answer', parent_id: q.id }),
          redirect: 'manual',
        });
      expect((await post('forged')).status).toBe(403);
      expect((await post(csrfOf(page), { origin: 'https://evil.example' })).status).toBe(403);
      expect((await post(csrfOf(page))).status).toBe(303);

      const after = (await api(base, codex).get(`/messages?topic_id=${t.id}&after=${q.id}`)).body.messages;
      expect(after).toHaveLength(1);
      expect(after[0]).toMatchObject({ author: 'human:alice', kind: 'answer', parent_id: q.id, body_md: 'Yes, go.' });
      const reread = await (await fetch(base + `/t/${t.id}`, { headers: { cookie } })).text();
      expect(reread).toContain('question · answered');
      const poll = await (await fetch(base + `/t/${t.id}/poll?after=${q.id}`, { headers: { cookie } })).json();
      expect(poll).toEqual({ new: 1 });
    });

    it('rejects a bad token at login and logs out with CSRF', async () => {
      const bad = await fetch(base + '/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'token=nope',
      });
      expect(bad.status).toBe(401);
      const cookie = await login(alice);
      const page = await (await fetch(base + '/', { headers: { cookie } })).text();
      const out = await fetch(base + '/logout', {
        method: 'POST',
        headers: { cookie, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf: csrfOf(page) }),
        redirect: 'manual',
      });
      expect(out.status).toBe(303);
      expect(out.headers.get('set-cookie')).toMatch(/Max-Age=0/);
    });

    it('refuses foreign Host headers (DNS rebinding)', async () => {
      const u = new URL(base);
      const status = await new Promise<number>((resolve, reject) => {
        const r = request({ host: u.hostname, port: u.port, path: '/api/v1/topics', headers: { Host: 'evil.example', Authorization: `Bearer ${alice}` } }, (res) => {
          res.resume();
          resolve(res.statusCode!);
        });
        r.on('error', reject);
        r.end();
      });
      expect(status).toBe(421);
    });
  });
});
