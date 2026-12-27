/**
 * Page standing on every page-describing tool (#543): list_pages,
 * search_pages and get_page carry each page's `doc_status` and `kind`, read
 * from the same index record the web pages, `api/` and the OKF export use.
 *
 * Expectations are recomputed from the committed index, never from the
 * server. The example corpus has a superseded page and thirteen kinds, so a
 * server that hardcoded a value, or read the fields off the wrong page,
 * fails here.
 */
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fixture } from '../corpus/helpers.js';
import { SurfaceClient } from './harness.js';
import { connectFixture, resultJson } from './helpers.js';

interface Standing {
  id: string;
  doc_status: string;
  kind: string;
}

/** page id -> { doc_status, kind } straight from the committed index records. */
function standingFromIndex(): Map<string, { doc_status: string; kind: string }> {
  const index = JSON.parse(readFileSync(`${fixture('example')}/api/index.json`, 'utf8')) as {
    pages: Array<{ _links: { self?: { href: string } }; doc_status: string; kind: string }>;
  };
  const standing = new Map<string, { doc_status: string; kind: string }>();
  for (const record of index.pages) {
    if (record._links.self === undefined) continue;
    const id = new URL(record._links.self.href).pathname.split('/api/pages/')[1]!.replace(/\.json$/, '');
    standing.set(id, { doc_status: record.doc_status, kind: record.kind });
  }
  return standing;
}

describe('page standing (doc_status, kind) on the page tools', () => {
  let client: SurfaceClient;
  const expected = standingFromIndex();

  beforeAll(async () => {
    client = await connectFixture('example');
  });

  afterAll(async () => {
    await client.close();
  });

  it('the fixture can tell a pass-through from a constant', () => {
    const statuses = new Set([...expected.values()].map((s) => s.doc_status));
    const kinds = new Set([...expected.values()].map((s) => s.kind));
    expect(statuses.size).toBeGreaterThan(1);
    expect(kinds.size).toBeGreaterThan(1);
  });

  it('list_pages carries every page its own doc_status and kind', async () => {
    const pages = resultJson(await client.callTool('list_pages')) as Standing[];
    expect(pages.length).toBe(expected.size);
    for (const page of pages) {
      expect({ id: page.id, doc_status: page.doc_status, kind: page.kind }).toEqual({ id: page.id, ...expected.get(page.id) });
    }
  });

  it('search_pages carries doc_status and kind on each match', async () => {
    const matches = resultJson(await client.callTool('search_pages', { query: 'superseded' })) as Standing[];
    expect(matches.map((m) => m.id)).toContain('architecture/superseded-note');
    for (const match of matches) {
      expect({ id: match.id, doc_status: match.doc_status, kind: match.kind }).toEqual({ id: match.id, ...expected.get(match.id) });
    }
  });

  it('get_page tells a superseded page from an active one, in both result channels', async () => {
    for (const id of ['architecture/superseded-note', 'guides/getting-started']) {
      const result = await client.callTool('get_page', { id });
      const page = resultJson(result) as Standing;
      expect({ doc_status: page.doc_status, kind: page.kind }).toEqual(expected.get(id));
      expect(result.structuredContent).toMatchObject({ doc_status: page.doc_status, kind: page.kind });
    }
    expect(expected.get('architecture/superseded-note')?.doc_status).toBe('superseded');
    expect(expected.get('guides/getting-started')?.doc_status).toBe('active');
  });
});
