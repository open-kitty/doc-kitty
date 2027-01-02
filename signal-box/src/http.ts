/**
 * The Signal Box HTTP process: JSON API under /api/v1 (Bearer token) and a
 * server-rendered browser UI (HttpOnly session cookie + CSRF token). Binds to
 * 127.0.0.1 only and rejects any Host header outside the allow-list, which
 * blocks DNS-rebinding pages from talking to it.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { InputError, type Participant, type Store } from './store.js';
import { errorPage, loginPage, searchPage, topicPage, topicsPage } from './ui.js';

const MAX_REQUEST = 256 * 1024;
const COOKIE = 'sbx_session';
const ALLOWED_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

export const CSP =
  "default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

const STATIC: Record<string, { type: string; body: Buffer }> = {
  '/static/app.css': { type: 'text/css; charset=utf-8', body: readFileSync(new URL('../static/app.css', import.meta.url)) },
  '/static/poll.js': { type: 'text/javascript; charset=utf-8', body: readFileSync(new URL('../static/poll.js', import.meta.url)) },
};

export interface AppOptions {
  /** Secret for CSRF tokens; random per process by default. */
  secret?: Buffer;
}

export function hostAllowed(host: string | undefined): boolean {
  if (!host) return false;
  const m = /^(\[[^\]]+\]|[^:]+)(?::(\d+))?$/.exec(host.toLowerCase());
  return !!m && ALLOWED_HOSTS.has(m[1]!);
}

function baseHeaders(res: ServerResponse): void {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cache-Control', 'no-store');
}

function send(res: ServerResponse, status: number, type: string, body: string | Buffer): void {
  res.statusCode = status;
  res.setHeader('Content-Type', type);
  res.end(body);
}
const json = (res: ServerResponse, status: number, payload: unknown) =>
  send(res, status, 'application/json; charset=utf-8', JSON.stringify(payload));
const html = (res: ServerResponse, status: number, body: string) => send(res, status, 'text/html; charset=utf-8', body);
const redirect = (res: ServerResponse, to: string) => {
  res.statusCode = 303;
  res.setHeader('Location', to);
  res.end();
};

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_REQUEST) throw new InputError('request body too large', 413);
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) throw new InputError('Content-Type must be application/json', 415);
  try {
    const v = JSON.parse(await readBody(req)) as unknown;
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error();
    return v as Record<string, unknown>;
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('body must be a JSON object');
  }
}

async function readForm(req: IncomingMessage): Promise<URLSearchParams> {
  if (!/^application\/x-www-form-urlencoded\b/i.test(req.headers['content-type'] ?? '')) throw new InputError('unsupported form encoding', 415);
  return new URLSearchParams(await readBody(req));
}

function cookies(req: IncomingMessage): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function safeHost(origin: string): string | undefined {
  try {
    return new URL(origin).host;
  } catch {
    return undefined;
  }
}

function bearer(req: IncomingMessage): string {
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization ?? '');
  return m ? m[1]! : '';
}

function num(v: string | null): number | undefined {
  return v === null || v === '' ? undefined : Number(v);
}

export function createApp(store: Store, options: AppOptions = {}): Server {
  const secret = options.secret ?? randomBytes(32);
  const csrfFor = (token: string) => createHmac('sha256', secret).update(`csrf:${token}`).digest('base64url');
  const csrfOk = (token: string, given: string | null) => {
    const want = Buffer.from(csrfFor(token));
    const got = Buffer.from(given ?? '');
    return got.length === want.length && timingSafeEqual(got, want);
  };

  async function api(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
    const me = await store.participantForToken(bearer(req));
    if (!me) return json(res, 401, { error: 'missing or invalid bearer token' });
    const p = url.pathname.slice('/api/v1'.length);
    const q = url.searchParams;
    let m: RegExpExecArray | null;
    if (req.method === 'GET' && p === '/me') return json(res, 200, me);
    if (p === '/topics' && req.method === 'GET') return json(res, 200, { topics: await store.listTopics() });
    if (p === '/topics' && req.method === 'POST') return json(res, 201, await store.createTopic(me.id, await readJson(req)));
    if ((m = /^\/topics\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const topic = await store.getTopic(m[1]!);
      if (!topic) return json(res, 404, { error: 'topic not found' });
      const page = await store.listMessages({
        topicId: topic.id,
        after: q.get('after') ?? undefined,
        limit: num(q.get('limit')),
        openQuestions: q.get('open_questions') === 'true',
      });
      return json(res, 200, { topic, ...page });
    }
    if ((m = /^\/topics\/([^/]+)\/messages$/.exec(p)) && req.method === 'POST')
      return json(res, 201, await store.postMessage(me.id, m[1]!, await readJson(req)));
    if (p === '/messages' && req.method === 'GET')
      return json(
        res,
        200,
        await store.listMessages({
          topicId: q.get('topic_id') ?? undefined,
          after: q.get('after') ?? undefined,
          limit: num(q.get('limit')),
          openQuestions: q.get('open_questions') === 'true',
        }),
      );
    if (p === '/search' && req.method === 'GET')
      return json(res, 200, {
        messages: await store.search(q.get('q') ?? '', { topicId: q.get('topic_id') ?? undefined, limit: num(q.get('limit')) }),
      });
    return json(res, 404, { error: 'not found' });
  }

  async function ui(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
    const p = url.pathname;
    if (p === '/login' && req.method === 'GET') return html(res, 200, loginPage());
    if (p === '/login' && req.method === 'POST') {
      const token = (await readForm(req)).get('token')?.trim() ?? '';
      if (!(await store.participantForToken(token))) return html(res, 401, loginPage('That token is not valid.'));
      res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000`);
      return redirect(res, '/');
    }
    const token = cookies(req)[COOKIE] ?? '';
    const me = await store.participantForToken(token);
    if (!me) return p === '/' || req.method === 'GET' ? redirect(res, '/login') : html(res, 401, errorPage(null, 401, 'Sign in first.'));
    const csrf = csrfFor(token);

    if (req.method === 'POST') {
      const form = await readForm(req);
      if (!csrfOk(token, form.get('csrf'))) return html(res, 403, errorPage(me, 403, 'The form expired or did not come from this site. Reload and try again.'));
      if (p === '/logout') {
        res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
        return redirect(res, '/login');
      }
      if (p === '/topics') {
        const t = await store.createTopic(me.id, {
          title: form.get('title'),
          repo_uuid: form.get('repo_uuid'),
          undertaking_ulid: form.get('undertaking_ulid'),
        });
        return redirect(res, `/t/${t.id}`);
      }
      const m = /^\/t\/([^/]+)\/messages$/.exec(p);
      if (m) {
        const msg = await store.postMessage(me.id, m[1]!, {
          body: form.get('body'),
          kind: form.get('kind') ?? 'note',
          parent_id: form.get('parent_id'),
        });
        return redirect(res, `/t/${msg.topic_id}#m-${msg.id}`);
      }
      return html(res, 404, errorPage(me, 404, 'Not found.'));
    }

    if (req.method !== 'GET') return html(res, 405, errorPage(me, 405, 'Method not allowed.'));
    if (p === '/') {
      const [topics, open] = await Promise.all([store.listTopics(), store.listMessages({ openQuestions: true, limit: 50 })]);
      return html(res, 200, topicsPage(me, csrf, topics, open.messages));
    }
    if (p === '/search') {
      const q = url.searchParams.get('q') ?? '';
      return html(res, 200, searchPage(me, csrf, q, q.trim() ? await store.search(q, { limit: 50 }) : []));
    }
    let m = /^\/t\/([^/]+)\/poll$/.exec(p);
    if (m) {
      const page = await store.listMessages({ topicId: m[1]!, after: url.searchParams.get('after') || undefined, limit: MAX_POLL });
      return json(res, 200, { new: page.messages.length });
    }
    m = /^\/t\/([^/]+)$/.exec(p);
    if (m) {
      const topic = await store.getTopic(m[1]!);
      if (!topic) return html(res, 404, errorPage(me, 404, 'No such topic.'));
      const all = [];
      let after: string | undefined;
      for (;;) {
        const page = await store.listMessages({ topicId: topic.id, after, limit: 200 });
        all.push(...page.messages);
        if (!page.has_more || all.length >= 2000) break;
        after = page.next_cursor ?? undefined;
      }
      return html(res, 200, topicPage(me, csrf, topic, all));
    }
    return html(res, 404, errorPage(me, 404, 'Not found.'));
  }

  return createServer((req, res) => {
    baseHeaders(res);
    if (!hostAllowed(req.headers.host)) return send(res, 421, 'text/plain; charset=utf-8', 'Host not allowed\n');
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    // Cross-site form posts (including login CSRF) carry a foreign Origin.
    const origin = req.headers.origin;
    if (req.method !== 'GET' && origin && origin !== 'null' && !hostAllowed(safeHost(origin)))
      return send(res, 403, 'text/plain; charset=utf-8', 'Cross-origin request refused\n');
    const handler = async () => {
      const st = STATIC[url.pathname];
      if (st && req.method === 'GET') {
        res.setHeader('Cache-Control', 'max-age=300');
        return send(res, 200, st.type, st.body);
      }
      if (url.pathname === '/healthz') return json(res, 200, { ok: true });
      if (url.pathname.startsWith('/api/v1/')) return api(req, res, url);
      return ui(req, res, url);
    };
    handler().catch((error: unknown) => {
      if (res.headersSent) return res.end();
      const isApi = url.pathname.startsWith('/api/');
      if (error instanceof InputError) {
        return isApi ? json(res, error.status, { error: error.message }) : html(res, error.status, errorPage(null, error.status, error.message));
      }
      const code = (error as { code?: string }).code;
      if (code === '23505') return isApi ? json(res, 409, { error: 'conflict' }) : html(res, 409, errorPage(null, 409, 'Conflict.'));
      process.stderr.write(`signal-box: ${error instanceof Error ? error.stack : String(error)}\n`);
      return isApi ? json(res, 500, { error: 'internal error' }) : html(res, 500, errorPage(null, 500, 'Internal error.'));
    });
  });
}

const MAX_POLL = 200;
