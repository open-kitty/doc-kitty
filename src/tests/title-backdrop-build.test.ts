/**
 * The title backdrop in real builds (ADR-0097, #562): page art, default art, art
 * that is not there, and `true` with no default, themed and with no theme. The
 * markup is the cross-repository contract (Operation Open Door §2.10). A plain
 * page's markup is held by the chrome page golden (`chrome-baseline.test.ts`).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildChromeFixture } from './fixtures/chrome/harness.mjs';
import { OPEN_DOOR_FILES, OPEN_DOOR_OPTIONS } from './fixtures/chrome/open-door-pages.mjs';

const BUILD_TIMEOUT = 240_000;
const page = (slug: string) => `guides/${slug}/index.html`;

/** The element opening at the first match of `open`, to its matching close tag. */
function element(html: string, open: RegExp, tag: string): string | undefined {
  const start = html.search(open);
  if (start === -1) return undefined;
  const tags = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
  tags.lastIndex = start;
  let depth = 0;
  for (let m = tags.exec(html); m; m = tags.exec(html)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(start, tags.lastIndex);
  }
  return undefined;
}
const header = (html: string) => element(html, /<header class="dk-title dk-title--backdrop"/, 'header');
const h1Count = (html: string) => (html.match(/<h1\b/g) ?? []).length;
const ogImage = (html: string) => /<meta property="og:image" content="([^"]*)"/.exec(html)?.[1];

describe.each([
  ['themed', {}],
  ['unthemed', { theme: null }],
])('the title backdrop, %s', (_name, themeOption) => {
  let build: ReturnType<typeof buildChromeFixture>;
  const html = (rel: string) => readFileSync(path.join(build.dist, rel), 'utf8');

  it(
    'builds',
    () => {
      build = buildChromeFixture({ options: { ...OPEN_DOOR_OPTIONS, ...themeOption }, files: OPEN_DOOR_FILES });
      expect(build.status, build.output).toBe(0);
    },
    BUILD_TIMEOUT,
  );

  it('wraps the unchanged title block of a page-art page in the contract markup', () => {
    const block = header(html(page('chapter-art')));
    expect(block).toBeDefined();
    expect(block).toMatch(/^<header class="dk-title dk-title--backdrop" data-dk-title-backdrop="page"[^>]*>\s*<div class="dk-title__art"[^>]*>\s*<img[^>]*class="dk-title__img[^"]*"/);
    const img = /<img[^>]*>/.exec(block!)![0];
    expect(img).toMatch(/\salt=""?[\s>]|\salt(\s|>)/);
    expect(img).toMatch(/srcset="[^"]*_astro\/art\.[^"]*640w/);
    expect(img).toContain('loading="eager"');
    expect(img).toContain('object-position: center 40%');
    const body = element(block!, /<div class="dk-title__body"/, 'div')!;
    // The H1 and the band host, in order, inside the body; the hero host follows the header.
    const order = ['<h1 id="_top"', 'class="dk-metadata-band" data-dk-slot="dk:metadata-band"'].map((s) => body.indexOf(s));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(body).not.toContain('data-dk-slot="dk:page-hero"');
    const doc = html(page('chapter-art'));
    expect(doc.indexOf('data-dk-slot="dk:page-hero"')).toBeGreaterThan(doc.indexOf('</header>', doc.indexOf('dk-title--backdrop')));
    expect(body).toMatch(/class="dk-band[ "]/);
  });

  it('keeps one h1, with id _top, inside the searchable body', () => {
    // `chapter-long` is a draft: it is out of search, so its <main> has no
    // data-pagefind-body; the others are published.
    for (const slug of ['chapter-art', 'chapter-long', 'chapter-default', 'chapter-missing']) {
      const doc = html(page(slug));
      expect(h1Count(doc), slug).toBe(1);
      expect(doc, slug).toMatch(/<h1 id="_top"/);
      const main = element(doc, slug === 'chapter-long' ? /<main\b/ : /<main data-pagefind-body/, 'main');
      expect(main, slug).toContain('<h1 id="_top"');
    }
    expect(element(html(page('chapter-art')), /<main data-pagefind-body/, 'main')).toContain('class="dk-title dk-title--backdrop"');
  });

  it('gives the image alt text only when the page names it', () => {
    const img = /<img[^>]*class="dk-title__img[^>]*>/.exec(html(page('chapter-long')))![0];
    expect(img).toContain('alt="A pale gradient with a gold sun on the right"');
  });

  it('shows the default art for true', () => {
    expect(header(html(page('chapter-default')))).toMatch(/data-dk-title-backdrop="default"/);
  });

  it('renders a plain title, and warns, when the art is not there', () => {
    expect(html(page('chapter-missing'))).not.toContain('dk-title--backdrop');
    expect(build.output).toMatch(/\[dk:title-backdrop\] \S*chapter-missing\.md: title_backdrop\.src \S*not-there\.png was not found, so the title is plain/);
  });

  it('never makes the backdrop the share image', () => {
    for (const slug of ['chapter-art', 'chapter-default']) {
      const og = ogImage(html(page(slug)));
      expect(og, slug).toBeDefined();
      expect(og, slug).not.toMatch(/_astro\/art\./);
    }
  });

  it('renders a hero_image figure after the opener, never over the art, and keeps it the share image', () => {
    const doc = html(page('chapter-hero'));
    const block = header(doc)!;
    expect(block).not.toMatch(/<figure class="dk-hero/);
    expect(doc.slice(doc.indexOf(block) + block.length)).toMatch(/^\s*<div class="dk-page-hero" data-dk-slot="dk:page-hero">\s*<figure class="dk-hero/);
    expect(ogImage(doc)).toMatch(/_astro\/art\./);
    expect(ogImage(doc)).not.toMatch(/_astro\/wide\./);
  });

  it('ignores the field on a Persona page, which has no title block, without a warning', () => {
    expect(html('context/audience/reader/index.html')).not.toContain('dk-title');
    expect(build.output).not.toMatch(/\[dk:title-backdrop\][^\n]*reader\.md/);
  });

  it('leaves a page without the field plain', () => {
    expect(html(page('getting-started'))).not.toContain('dk-title');
  });
});

describe('true with no default configured', () => {
  it(
    'renders plain and warns',
    () => {
      const build = buildChromeFixture({ options: { theme: null }, files: OPEN_DOOR_FILES });
      expect(build.status, build.output).toBe(0);
      expect(readFileSync(path.join(build.dist, page('chapter-default')), 'utf8')).not.toContain('dk-title--backdrop');
      expect(build.output).toMatch(/\[dk:title-backdrop\] \S*chapter-default\.md: title_backdrop is true, but the site and theme set no assets\.titleBackdrop/);
      // Page art still works without a default.
      expect(readFileSync(path.join(build.dist, page('chapter-art')), 'utf8')).toContain('data-dk-title-backdrop="page"');
    },
    BUILD_TIMEOUT,
  );
});
