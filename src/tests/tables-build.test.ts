/**
 * Tables in a real build (ADR-0098, #564): the Open Door fixture pages, themed.
 * Every table is in a labelled scroll region; only the marked one is stacked, in
 * Markdown and in MDX; the stacked layout's sheet carries the breakpoint.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildChromeFixture } from './fixtures/chrome/harness.mjs';
import { OPEN_DOOR_FILES, OPEN_DOOR_OPTIONS } from './fixtures/chrome/open-door-pages.mjs';

const BUILD_TIMEOUT = 240_000;
const REGION = /<div class="dk-table-scroll" role="region" tabindex="0" aria-label="([^"]*)">\s*<table([^>]*)>/g;

describe('tables', () => {
  let build: ReturnType<typeof buildChromeFixture>;
  const html = (rel: string) => readFileSync(path.join(build.dist, rel), 'utf8');

  it(
    'builds',
    () => {
      // Its own build (a distinct request): title-backdrop-build.test.ts builds the
      // Open Door pages themed too, and two files building one root at once race.
      build = buildChromeFixture({ options: { ...OPEN_DOOR_OPTIONS }, files: OPEN_DOOR_FILES, env: { DK_TEST_SUITE: 'tables' } });
      expect(build.status, build.output).toBe(0);
    },
    BUILD_TIMEOUT,
  );

  it('wraps every table in a named, focusable region; only the marked one stacks', () => {
    const page = html('guides/tables/index.html');
    const found = [...page.matchAll(REGION)].map((m) => ({ label: m[1], stacked: /dk-table--stack/.test(m[2] ?? '') }));
    expect(found).toEqual([
      { label: 'Table: Fields', stacked: true },
      { label: 'Table: Comparison', stacked: false },
      { label: 'Table: Wide', stacked: false },
    ]);
    expect((page.match(/<table\b/g) ?? []).length).toBe(found.length);
  });

  it('labels each body cell of the stacked table with its column header, and keeps table roles', () => {
    const page = html('guides/tables/index.html');
    const table = /<table[^>]*dk-table--stack[\s\S]*?<\/table>/.exec(page)![0];
    expect(table).toMatch(/<table[^>]*role="table"/);
    expect((table.match(/role="columnheader"/g) ?? []).length).toBe(3);
    const labels = [...table.matchAll(/<td[^>]*data-label="([^"]*)"/g)].map((m) => m[1]);
    expect(labels).toEqual(['Field', 'Required', 'Meaning', 'Field', 'Required', 'Meaning', 'Field', 'Required', 'Meaning']);
    // The applied marker is gone; only the stray one (which marks nothing) is left, as a comment.
    expect(page.match(/dk-table: stack/g) ?? [], 'one marker left: the stray one').toHaveLength(1);
  });

  it('takes the MDX form of the marker', () => {
    expect(html('guides/tables-mdx/index.html')).toMatch(/aria-label="Table: Fields">\s*<table[^>]*dk-table--stack/);
  });

  it('warns about a marker that marks nothing, and leaves it in the source as a comment', () => {
    expect(build.output).toMatch(/\[dk:table\] \S*tables\.md:\d+: a "dk-table: stack" marker must be directly followed by a table/);
  });

  it('ships the stacked layout with the default breakpoint', () => {
    const css = readdirSync(path.join(build.dist, '_astro'))
      .filter((f) => f.endsWith('.css'))
      .map((f) => readFileSync(path.join(build.dist, '_astro', f), 'utf8'))
      .join('\n');
    expect(css).toMatch(/@container dk-table \(width<40rem\)/);
    expect(css).toContain('.dk-table-scroll{');
  });
});
