/**
 * docs-outside-site.test.ts — a docs tree that is a SIBLING of the site project
 * (#266): `repo/site/` holds the Astro project and `repo/docs/` the docs, wired
 * with `docsDir: '../docs'`. spec-kitty builds docs.spec-kitty.ai this way.
 *
 * A crafted copy of the consumer fixture is rearranged into that layout, built
 * from the packed toolkit tarball, and checked for what #266 names: the
 * sidebar's nested sections, edit and source links, `llms.txt`, the OKF export
 * and the gates' `--astro-config` discovery, run as the guide documents them.
 *
 * Run with the other consumption tests:
 *   ( cd src && ./node_modules/.bin/vitest run --root ../tests/consumption docs-outside-site )
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  buildFixture,
  capture,
  craftFixtureCopy,
  installFixture,
  makeCraftRoot,
  packToolkit,
  useNoopImageService,
} from './crafted-fixture';
import { checkOkfBundle } from '../../src/lib/okf-export/conformance.mjs';

const BASE = '/consumer-fixture';
const EDIT_BASE = 'https://github.com/example-org/example-repo/edit/main/site/';

let repo = '';
let site = '';
let dist = '';
let build: { status: number; output: string } = { status: 1, output: 'not built' };

function patch(file: string, from: string, to: string): void {
  const text = readFileSync(file, 'utf8');
  if (!text.includes(from)) throw new Error(`anchor not found in ${file}: ${from}`);
  writeFileSync(file, text.replace(from, to));
}

function html(route: string): string {
  return readFileSync(path.join(dist, route, 'index.html'), 'utf8');
}

beforeAll(() => {
  repo = makeCraftRoot('dk-docs-outside-');
  site = craftFixtureCopy(repo, 'site');
  // The docs tree moves out of the site project, next to it.
  renameSync(path.join(site, 'docs'), path.join(repo, 'docs'));
  useNoopImageService(site);
  const config = path.join(site, 'astro.config.mjs');
  patch(
    config,
    "    title: 'Consumer Fixture',",
    [
      "    title: 'Consumer Fixture',",
      "    docsDir: '../docs',",
      "    repository: { provider: 'github', repo: 'example-org/example-repo', branch: 'main', siteDir: 'site' },",
      `    starlight: { editLink: { baseUrl: '${EDIT_BASE}' } },`,
    ].join('\n'),
  );
  const content = path.join(site, 'src', 'content.config.ts');
  patch(content, "docKittyDocsLoader({ base: 'docs' })", "docKittyDocsLoader({ base: '../docs' })");
  patch(content, 'docKittyBibliographyLoader()', "docKittyBibliographyLoader({ path: '../docs/_meta/bibliography.yaml' })");
  patch(content, 'docKittyToolsLoader()', "docKittyToolsLoader({ path: '../docs/_meta/tools.yaml' })");

  packToolkit(site);
  const install = installFixture(site);
  if (install.status !== 0) throw new Error(`install failed:\n${install.output}`);
  build = buildFixture(site);
  dist = path.join(site, 'dist');
}, 900_000);

afterAll(() => {
  if (repo && !process.env.DK_KEEP_CRAFT) rmSync(repo, { recursive: true, force: true });
});

describe('docs outside the site project: docsDir ../docs (#266)', () => {
  it('builds', () => {
    expect(build.status, build.output).toBe(0);
    expect(existsSync(path.join(dist, 'index.html'))).toBe(true);
  });

  it('builds the section indexes and the nested pages, and the sidebar links them', () => {
    const home = html('');
    // A top-level section and a page two folders down are both in the sidebar.
    expect(home).toContain(`href="${BASE}/rhetoric/"`);
    expect(home).toContain(`href="${BASE}/rhetoric/book-one/chapter-01/"`);
    expect(existsSync(path.join(dist, 'rhetoric', 'book-one', 'chapter-01', 'index.html'))).toBe(true);
  });

  it('points the edit link at the file in the repository, not outside it', () => {
    const page = html('rhetoric/book-one/chapter-01');
    expect(page).toContain(
      'href="https://github.com/example-org/example-repo/edit/main/docs/rhetoric/book-one/chapter-01.md"',
    );
    expect(page).not.toMatch(/edit\/main\/site\/\.\.\//);
  });

  it('points the source link at docs/… in the repository', () => {
    expect(html('rhetoric/book-one/chapter-01')).toContain(
      'https://github.com/example-org/example-repo/blob/main/docs/rhetoric/book-one/chapter-01.md',
    );
  });

  it('lists the pages in llms.txt', () => {
    const llms = readFileSync(path.join(dist, 'llms.txt'), 'utf8');
    expect(llms).toContain(`${BASE}/rhetoric/book-one/chapter-01/`);
  });

  it('exports a conformant OKF bundle', () => {
    expect(checkOkfBundle(path.join(dist, 'okf'))).toEqual([]);
  });

  // As consumer-setup.md documents it: `pnpm --dir site exec <gate> ../docs … --root ..`.
  // `../docs` is outside the site project, so the gates need `--root ..` (#457).
  it('runs the gates from the site project on ../docs with --astro-config and --root ..', () => {
    const bin = (name: string) => path.join(site, 'node_modules', '.bin', name);
    const args = ['../docs', '--astro-config', 'astro.config.mjs', '--root', '..'];
    for (const gate of ['dockitty-validate-frontmatter', 'dockitty-check-links']) {
      const run = capture(bin(gate), gate === 'dockitty-check-links' ? [...args, '--strict'] : args, { cwd: site });
      expect(run.status, `${gate}:\n${run.output}`).toBe(0);
      expect(run.output).toContain('(from astro.config.mjs)');
      expect(run.output).not.toContain('no astro.config.* found');
    }
    const built = capture(
      bin('dockitty-assert-no-broken-links'),
      ['dist', '--base', BASE, '--site', 'https://consumer.example.com', '--docs', '../docs', '--root', '..'],
      { cwd: site },
    );
    expect(built.status, built.output).toBe(0);
  });

  it('negative: without --root, ../docs is refused as outside the site project (#457)', () => {
    const run = capture(path.join(site, 'node_modules', '.bin', 'dockitty-check-links'), ['../docs', '--strict', '--astro-config', 'astro.config.mjs'], { cwd: site });
    expect(run.status).toBe(2);
    expect(run.output).toContain('<root> ../docs is outside the project root');
  });
});
