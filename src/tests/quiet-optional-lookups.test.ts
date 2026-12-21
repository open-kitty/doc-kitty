/**
 * #479 — a consumer build must not warn about collections or entries it never
 * had. The toolkit used to read the `bibliography` and `tools` collections for
 * any page with `external_references`, even inline ones, and to look up the
 * docs entry `404` for Starlight's built-in 404 page, which has none. Astro
 * warns on each ("does not exist or is empty", "Entry docs → 404 was not
 * found"). The toolkit now reads a catalog only when a page cites it, and skips
 * the lookup for Starlight's own 404 page.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { citedCatalogs } from '../lib/catalog.js';

const { getEntry } = vi.hoisted(() => ({ getEntry: vi.fn(async () => undefined) }));
vi.mock('astro:content', () => ({ getEntry }));

const { currentPageLinks } = await import('../lib/page-formats-route.js');

describe('citedCatalogs (#479)', () => {
  it('names no catalog for inline references only', () => {
    expect(citedCatalogs([{ url: 'https://a.example', title: 'A' }])).toEqual({ bibliography: false, tools: false });
  });

  it('names each catalog a page cites', () => {
    expect(citedCatalogs([{ type: 'biblio', id: 'x' }])).toEqual({ bibliography: true, tools: false });
    expect(citedCatalogs([{ type: 'tool', id: 'y' }])).toEqual({ bibliography: false, tools: true });
  });

  it('reads both catalogs for an unknown type, so resolution still fails loudly', () => {
    expect(citedCatalogs([{ type: 'paper', id: 'z' } as never])).toEqual({ bibliography: true, tools: true });
  });
});

describe('currentPageLinks on entries Starlight made up (#479)', () => {
  beforeEach(() => getEntry.mockClear());

  it('does not look up a docs entry Starlight made up', async () => {
    const docs = mkdtempSync(path.join(tmpdir(), 'dk-404-'));
    await currentPageLinks({ id: '404', filePath: path.join(docs, '404.md') });
    expect(getEntry).not.toHaveBeenCalled();
  });

  it('still looks up a site’s own 404 page', async () => {
    const docs = mkdtempSync(path.join(tmpdir(), 'dk-404-'));
    writeFileSync(path.join(docs, '404.md'), '---\ntitle: Lost\n---\n');
    await currentPageLinks({ id: '404', filePath: path.join(docs, '404.md') });
    expect(getEntry).toHaveBeenCalledWith('docs', '404');
  });

  it('does not look up a StarlightPage route (print, paged hub, OpenAPI)', async () => {
    await currentPageLinks({ id: 'print/guides', filePath: 'src/content/docs/print/guides.md' });
    expect(getEntry).not.toHaveBeenCalled();
  });

  it('looks up a page whose file exists', async () => {
    const docs = mkdtempSync(path.join(tmpdir(), 'dk-page-'));
    writeFileSync(path.join(docs, 'a.md'), '---\ntitle: A\n---\n');
    await currentPageLinks({ id: 'guides/a', filePath: path.join(docs, 'a.md') });
    expect(getEntry).toHaveBeenCalledWith('docs', 'guides/a');
  });

  it('looks up an entry without a filePath as before', async () => {
    await currentPageLinks({ id: 'guides/a' });
    expect(getEntry).toHaveBeenCalledWith('docs', 'guides/a');
  });
});
