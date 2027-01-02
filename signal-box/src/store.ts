/**
 * PostgreSQL store: migrations, participants, topics, messages. The ONLY
 * module that talks to the database. Attribution is always a parameter the
 * caller resolved from a token, never a value taken from a request body.
 */
import { createHash, randomBytes } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import pg from 'pg';
import { nextUlid, ULID_RE } from './ulid.js';

export const KINDS = ['note', 'question', 'answer', 'decision', 'completion'] as const;
export type Kind = (typeof KINDS)[number];
export const REF_KINDS = ['repo', 'undertaking', 'url', 'path'] as const;
export const MAX_BODY = 65536;
export const MAX_PAGE = 200;

export interface Ref {
  kind: (typeof REF_KINDS)[number];
  value: string;
}
export interface Participant {
  id: string;
  display_name: string;
}
export interface Topic {
  id: string;
  title: string;
  created_by: string;
  created_at: string;
  repo_uuid: string | null;
  undertaking_ulid: string | null;
  message_count?: number;
  open_questions?: number;
  last_message_id?: string | null;
}
export interface Message {
  id: string;
  topic_id: string;
  parent_id: string | null;
  author: string;
  author_display: string;
  kind: Kind;
  body_md: string;
  refs: Ref[] | null;
  created_at: string;
  answered?: boolean;
}

export class InputError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

/** Advisory-lock key serialising message inserts, so id order == commit order. */
const WRITE_LOCK = 0x5167_b0c5;

const MIGRATIONS_DIR = new URL('../migrations/', import.meta.url);

export function sha256(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

const MESSAGE_COLUMNS = `m.id, m.topic_id, m.parent_id, m.author, p.display_name AS author_display, m.kind, m.body_md,
  m.refs, m.created_at,
  CASE WHEN m.kind = 'question' THEN EXISTS (SELECT 1 FROM messages a WHERE a.parent_id = m.id AND a.kind = 'answer') END AS answered`;

function toMessage(r: Record<string, unknown>): Message {
  const m = { ...r, created_at: (r.created_at as Date).toISOString() } as unknown as Message;
  if (m.answered === null) delete m.answered;
  return m;
}

function toTopic(r: Record<string, unknown>): Topic {
  return {
    ...(r as unknown as Topic),
    created_at: (r.created_at as Date).toISOString(),
    ...(r.message_count === undefined ? {} : { message_count: Number(r.message_count) }),
    ...(r.open_questions === undefined ? {} : { open_questions: Number(r.open_questions) }),
  };
}

function clampLimit(limit: number | undefined, dflt = 50): number {
  if (limit === undefined || Number.isNaN(limit)) return dflt;
  return Math.max(1, Math.min(MAX_PAGE, Math.floor(limit)));
}

function checkUlid(value: string | undefined | null, name: string): void {
  if (value != null && !ULID_RE.test(value)) throw new InputError(`${name} must be a ULID`);
}

export function validateRefs(refs: unknown): Ref[] | null {
  if (refs === undefined || refs === null) return null;
  if (!Array.isArray(refs) || refs.length > 20) throw new InputError('refs must be an array of at most 20 entries');
  return refs.map((r) => {
    const ref = r as Partial<Ref>;
    if (!ref || !REF_KINDS.includes(ref.kind as Ref['kind']) || typeof ref.value !== 'string' || !ref.value || ref.value.length > 500)
      throw new InputError(`each ref needs kind in ${REF_KINDS.join('|')} and a value of 1..500 characters`);
    return { kind: ref.kind as Ref['kind'], value: ref.value };
  });
}

export class Store {
  readonly pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString, max: 10 });
  }

  close(): Promise<void> {
    return this.pool.end();
  }

  /** Apply pending migrations in file-name order; idempotent. Returns the versions applied. */
  async migrate(): Promise<string[]> {
    const files = readdirSync(MIGRATIONS_DIR)
      .filter((f) => /^\d{4}_.+\.sql$/.test(f))
      .sort();
    const client = await this.pool.connect();
    const applied: string[] = [];
    try {
      await client.query('SELECT pg_advisory_lock($1)', [WRITE_LOCK + 1]);
      await client.query(
        'CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
      );
      const done = new Set((await client.query('SELECT version FROM schema_migrations')).rows.map((r) => r.version as string));
      for (const file of files) {
        const version = file.slice(0, 4);
        if (done.has(version)) continue;
        await client.query('BEGIN');
        try {
          await client.query(readFileSync(new URL(file, MIGRATIONS_DIR), 'utf8'));
          await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
          await client.query('COMMIT');
          applied.push(version);
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        }
      }
    } finally {
      await client.query('SELECT pg_advisory_unlock($1)', [WRITE_LOCK + 1]).catch(() => {});
      client.release();
    }
    return applied;
  }

  /** Create a participant and return its freshly minted token (shown once; only the digest is stored). */
  async addParticipant(id: string, displayName: string): Promise<string> {
    if (!/^(human|agent):[a-z0-9][a-z0-9._-]{0,62}$/.test(id))
      throw new InputError("participant id must look like 'human:name' or 'agent:name' (lower-case)");
    const token = `sbx_${randomBytes(24).toString('base64url')}`;
    await this.pool.query('INSERT INTO participants (id, display_name, token_sha256) VALUES ($1, $2, $3)', [
      id,
      displayName,
      sha256(token),
    ]);
    return token;
  }

  async participantForToken(token: string): Promise<Participant | null> {
    if (!token) return null;
    const { rows } = await this.pool.query('SELECT id, display_name FROM participants WHERE token_sha256 = $1', [sha256(token)]);
    return (rows[0] as Participant | undefined) ?? null;
  }

  async listTopics(): Promise<Topic[]> {
    const { rows } = await this.pool.query(`
      SELECT t.*, count(m.id) AS message_count, max(m.id) AS last_message_id,
        count(*) FILTER (WHERE m.kind = 'question' AND NOT EXISTS
          (SELECT 1 FROM messages a WHERE a.parent_id = m.id AND a.kind = 'answer')) AS open_questions
      FROM topics t LEFT JOIN messages m ON m.topic_id = t.id
      GROUP BY t.id ORDER BY coalesce(max(m.id), t.id) DESC`);
    return rows.map(toTopic);
  }

  async getTopic(id: string): Promise<Topic | null> {
    if (!ULID_RE.test(id)) return null;
    const { rows } = await this.pool.query('SELECT * FROM topics WHERE id = $1', [id]);
    return rows[0] ? toTopic(rows[0]) : null;
  }

  async createTopic(
    author: string,
    input: { title?: unknown; repo_uuid?: unknown; undertaking_ulid?: unknown },
  ): Promise<Topic> {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (!title || title.length > 200) throw new InputError('title must be 1..200 characters');
    const repo = input.repo_uuid == null || input.repo_uuid === '' ? null : String(input.repo_uuid);
    if (repo && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(repo))
      throw new InputError('repo_uuid must be a UUID');
    const und = input.undertaking_ulid == null || input.undertaking_ulid === '' ? null : String(input.undertaking_ulid).toUpperCase();
    checkUlid(und, 'undertaking_ulid');
    const { rows } = await this.pool.query(
      'INSERT INTO topics (id, title, created_by, repo_uuid, undertaking_ulid) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [nextUlid(), title, author, repo, und],
    );
    return toTopic(rows[0]);
  }

  async postMessage(
    author: string,
    topicId: string,
    input: { body?: unknown; kind?: unknown; parent_id?: unknown; refs?: unknown },
  ): Promise<Message> {
    const body = typeof input.body === 'string' ? input.body.replace(/\r\n/g, '\n') : '';
    if (!body.trim()) throw new InputError('body must not be empty');
    if (Buffer.byteLength(body, 'utf8') > MAX_BODY) throw new InputError(`body exceeds ${MAX_BODY} bytes`, 413);
    const kind = (input.kind ?? 'note') as Kind;
    if (!KINDS.includes(kind)) throw new InputError(`kind must be one of ${KINDS.join(', ')}`);
    const parent = input.parent_id == null || input.parent_id === '' ? null : String(input.parent_id);
    checkUlid(parent, 'parent_id');
    const refs = validateRefs(input.refs);
    const topic = await this.getTopic(topicId);
    if (!topic) throw new InputError('topic not found', 404);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      // Serialise writers: ids are minted under the lock above the current
      // maximum, so a reader's "id > cursor" never skips a later commit.
      await client.query('SELECT pg_advisory_xact_lock($1)', [WRITE_LOCK]);
      if (parent) {
        const p = await client.query('SELECT topic_id FROM messages WHERE id = $1', [parent]);
        if (!p.rows[0] || p.rows[0].topic_id !== topicId) throw new InputError('parent_id is not a message in this topic');
      }
      const max = await client.query('SELECT max(id) AS id FROM messages');
      const id = nextUlid(max.rows[0].id as string | null);
      await client.query(
        'INSERT INTO messages (id, topic_id, parent_id, author, kind, body_md, refs) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [id, topicId, parent, author, kind, body, refs === null ? null : JSON.stringify(refs)],
      );
      await client.query('COMMIT');
      // Read back on the SAME connection: taking a second pool connection
      // while every pooled one waits on the write lock would deadlock.
      return (await this.getMessage(id, client))!;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async getMessage(id: string, via: pg.Pool | pg.PoolClient = this.pool): Promise<Message | null> {
    const { rows } = await via.query(
      `SELECT ${MESSAGE_COLUMNS} FROM messages m JOIN participants p ON p.id = m.author WHERE m.id = $1`,
      [id],
    );
    return rows[0] ? toMessage(rows[0]) : null;
  }

  /**
   * Chronological page of messages after `after` (exclusive cursor), across
   * all topics or one. `openQuestions` keeps only unanswered questions.
   */
  async listMessages(opts: { topicId?: string; after?: string; limit?: number; openQuestions?: boolean }): Promise<{
    messages: Message[];
    next_cursor: string | null;
    has_more: boolean;
  }> {
    checkUlid(opts.after, 'after');
    if (opts.topicId !== undefined) checkUlid(opts.topicId, 'topic_id');
    const limit = clampLimit(opts.limit);
    const where: string[] = [];
    const args: unknown[] = [];
    if (opts.topicId) where.push(`m.topic_id = $${args.push(opts.topicId)}`);
    if (opts.after) where.push(`m.id > $${args.push(opts.after)}`);
    if (opts.openQuestions)
      where.push(`m.kind = 'question' AND NOT EXISTS (SELECT 1 FROM messages a WHERE a.parent_id = m.id AND a.kind = 'answer')`);
    const { rows } = await this.pool.query(
      `SELECT ${MESSAGE_COLUMNS} FROM messages m JOIN participants p ON p.id = m.author
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY m.id LIMIT $${args.push(limit + 1)}`,
      args,
    );
    const more = rows.length > limit;
    const messages = rows.slice(0, limit).map(toMessage);
    return { messages, next_cursor: messages.length ? messages[messages.length - 1]!.id : (opts.after ?? null), has_more: more };
  }

  async search(q: string, opts: { topicId?: string; limit?: number } = {}): Promise<Message[]> {
    if (!q.trim()) throw new InputError('q must not be empty');
    if (opts.topicId !== undefined) checkUlid(opts.topicId, 'topic_id');
    const args: unknown[] = [q];
    const topic = opts.topicId ? `AND m.topic_id = $${args.push(opts.topicId)}` : '';
    const { rows } = await this.pool.query(
      `SELECT ${MESSAGE_COLUMNS} FROM messages m JOIN participants p ON p.id = m.author
       WHERE m.search @@ websearch_to_tsquery('simple', $1) ${topic}
       ORDER BY ts_rank(m.search, websearch_to_tsquery('simple', $1)) DESC, m.id DESC LIMIT $${args.push(clampLimit(opts.limit, 25))}`,
      args,
    );
    return rows.map(toMessage);
  }
}
