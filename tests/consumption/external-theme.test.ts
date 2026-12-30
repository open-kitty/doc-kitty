/**
 * external-theme.test.ts: a site that extends DocKitty only from outside (#596). A theme
 * and a directive plugin in a package of their own (`fixtures/acme-docs-theme`), on the
 * packed toolkit, through its public exports.
 *
 * It uses the extension points the consumer guide lists under "Extension points". When
 * one of the exports the site or the theme needs is gone, the build must fail.
 *
 *   ( cd src && ./node_modules/.bin/vitest run --root ../tests/consumption external-theme )
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildFixture, craftFixtureCopy, installFixture, makeCraftRoot, packToolkit, REPO_ROOT, useNoopImageService } from './crafted-fixture';

const THEME_DIR = path.join(REPO_ROOT, 'tests', 'consumption', 'fixtures', 'acme-docs-theme');
const BASE = '/consumer-fixture';
const TOOLKIT = '@open-kitty/doc-toolkit';

let root = '';
let site = '';
let manifestPath = '';
let build: { status: number; output: string } = { status: 1, output: 'not built' };

function patch(rel: string, from: string, to: string): void {
  const file = path.join(site, rel);
  const text = readFileSync(file, 'utf8');
  if (!text.includes(from)) throw new Error(`anchor not found in ${file}: ${from}`);
  writeFileSync(file, text.replace(from, to));
}

const files = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));

/** The export subpaths the site's code and the theme import, such as `./config`. */
function importedSubpaths(): string[] {
  const sources = [path.join(site, 'astro.config.mjs'), ...files(path.join(site, 'src')), ...files(THEME_DIR)];
  const found = new Set<string>();
  for (const file of sources.filter((name) => /\.(?:ts|mjs|astro)$/.test(name))) {
    for (const [, subpath] of readFileSync(file, 'utf8').matchAll(new RegExp(`from '${TOOLKIT}/([^']+)'`, 'g'))) found.add(`./${subpath}`);
  }
  return [...found].sort();
}

beforeAll(() => {
  root = makeCraftRoot('dk-external-theme-');
  site = craftFixtureCopy(root);
  useNoopImageService(site);
  // The fixture's own theme goes: the site's look comes from the package alone.
  rmSync(path.join(site, 'src', 'theme'), { recursive: true });
  patch(
    'astro.config.mjs',
    "import { pressTheme } from './src/theme/index.ts';",
    "import { acmeTheme } from '@acme/docs-theme';\nimport acmeDirectives from '@acme/docs-theme/directives';",
  );
  patch(
    'astro.config.mjs',
    '    theme: pressTheme,',
    [
      '    theme: acmeTheme,',
      '    markdown: { directivePlugins: [acmeDirectives] },',
      "    extraSurfaces: [{ id: 'products', path: '/api/products.json', label: 'Products', mediaType: 'application/json' }],",
    ].join('\n'),
  );
  writeFileSync(path.join(site, 'src/pages/api/products.json.ts'), "export const GET = () => new Response('[]');\n");
  const page = path.join(site, 'docs/guides/getting-started.md');
  writeFileSync(page, `${readFileSync(page, 'utf8')}\n:::recipe\nStir the pot.\n:::\n\n{blurb, class: focus}\nWatch the heat.\n{/blurb}\n`);

  packToolkit(site);
  const install = installFixture(site);
  if (install.status !== 0) throw new Error(`install failed:\n${install.output}`);
  // Installed as a package manager leaves it: a real folder in node_modules.
  cpSync(THEME_DIR, path.join(site, 'node_modules/@acme/docs-theme'), { recursive: true });
  manifestPath = path.join(site, 'node_modules', TOOLKIT, 'package.json');
  build = buildFixture(site);
}, 900_000);

afterAll(() => {
  if (root && !process.env.DK_KEEP_CRAFT) rmSync(root, { recursive: true, force: true });
});

describe('an external theme and plugin on the packed toolkit (#596)', () => {
  const read = (rel: string) => readFileSync(path.join(site, 'dist', rel), 'utf8');
  const guide = () => read('guides/getting-started/index.html');

  it('builds', () => {
    expect(build.status, build.output).toBe(0);
  });

  it("applies the theme's tokens, stylesheet, slot, logo and layout", () => {
    const css = files(path.join(site, 'dist')).filter((name) => name.endsWith('.css')).map((name) => readFileSync(name, 'utf8')).join('\n');
    expect(css).toMatch(/--dk-radius-md:\s*0?\.3125rem/);
    expect(css, 'the brand it extends').toContain('Swansea');
    expect(css).toMatch(/\.acme-recipe\s*\{[^}]*7px/);
    expect(guide()).toMatch(/<p class="acme-footer">\s*<img src="[^"]+" width="48" height="24" alt="Acme"/);
    expect(guide()).toContain('<div class="acme-tutorial">');
    expect(read('rhetoric/book-one/chapter-01/index.html'), 'control: only its own kind').not.toContain('acme-tutorial');
  });

  it("renders the plugin's own block and the blurb class it claims", () => {
    expect(guide()).toMatch(/<section class="acme-recipe">\s*<p>Stir the pot\./);
    expect(guide()).toMatch(/<aside class="acme-focus">\s*<p>Watch the heat\./);
  });

  it("lists the site's own machine route", () => {
    expect(JSON.parse(read('api/index.json'))._links.extra).toMatchObject([{ id: 'products', type: 'application/json' }]);
    expect(guide()).toContain(`href="${BASE}/api/products.json"`);
  });
});

describe('a missing export fails the build (#596)', () => {
  it('for every export the site and the theme import', () => {
    const original = readFileSync(manifestPath, 'utf8');
    const manifest = JSON.parse(original) as { exports: Record<string, string> };
    const keys = new Set(
      importedSubpaths().map((subpath) => {
        const key = Object.keys(manifest.exports).find((name) => name === subpath || (name.endsWith('/*') && subpath.startsWith(name.slice(0, -1))));
        expect(key, `${subpath} is not a public export`).toBeDefined();
        return key!;
      }),
    );
    expect([...keys]).toEqual(expect.arrayContaining(['./config', './schema', './routes', './themes/*']));
    try {
      for (const key of keys) {
        const { [key]: _removed, ...exports } = manifest.exports;
        writeFileSync(manifestPath, JSON.stringify({ ...manifest, exports }, null, 2));
        const broken = buildFixture(site);
        expect(broken.status, `the build passed without ${key}`).not.toBe(0);
        expect(broken.output, key).toMatch(new RegExp(`${key.replace(/\*$/, '')}[^\\n]*(?:is not (?:defined|exported)|not exported)|Missing "${key.replace(/\*$/, '')}`));
      }
    } finally {
      writeFileSync(manifestPath, original);
    }
  });
});
