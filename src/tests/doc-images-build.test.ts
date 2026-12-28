/**
 * Frontmatter images resolve wherever the docs tree sits (#561). The chrome
 * fixture is built with its docs at `docs`, `../docs` (outside the Astro root, as
 * this repository's own site has it) and `.build/docs` (a dot folder, as
 * open-kitty.github.io has it). In each, a page's `hero_image` renders and is its
 * share image, a Persona's avatar renders, and an image that is not there warns.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildChromeFixture } from './fixtures/chrome/harness.mjs';

const BUILD_TIMEOUT = 240_000;
const PAGE = 'guides/getting-started/index.html';
const PERSONA = 'context/audience/reader/index.html';
const MISSING = 'guides/undated/index.html';

const withFrontmatter = (file: string, extra: string): string => {
  const source = readFileSync(path.join(import.meta.dirname, 'fixtures/chrome/site', file), 'utf8');
  return source.replace(/^---\n/, `---\n${extra}`);
};

/** The page variant every layout builds: a hero, a Persona avatar and one missing image. */
export const IMAGE_FILES = {
  'docs/guides/getting-started.md': withFrontmatter(
    'docs/guides/getting-started.md',
    'hero_image:\n  src: ./assets/art.png\n  alt: A fixture hero\n',
  ),
  'docs/context/audience/reader.md': withFrontmatter(
    'docs/context/audience/reader.md',
    'hero_image:\n  src: ../../guides/assets/art.png\n  alt: The reader\n',
  ),
  'docs/guides/undated.md': withFrontmatter('docs/guides/undated.md', 'hero_image:\n  src: ./assets/nowhere.png\n  alt: Nothing\n'),
};

describe.each(['docs', '../docs', '.build/docs'])('frontmatter images with the docs tree at %s', (docsAt) => {
  let build: ReturnType<typeof buildChromeFixture>;
  const html = (rel: string) => readFileSync(path.join(build.dist, rel), 'utf8');

  it(
    'builds',
    () => {
      build = buildChromeFixture({ files: IMAGE_FILES, docsAt });
      expect(build.status, build.output).toBe(0);
    },
    BUILD_TIMEOUT,
  );

  it('renders the hero through the image pipeline', () => {
    const page = html(PAGE);
    expect(page).toMatch(/<figure class="dk-hero[^"]*"[^>]*>\s*<img[^>]*alt="A fixture hero"/);
    expect(page).toMatch(/<img[^>]*srcset="[^"]*_astro\/art\.[^"]*480w/);
  });

  it('makes the hero the share image', () => {
    expect(html(PAGE)).toMatch(/<meta property="og:image" content="[^"]*\/_astro\/art\.[^"]*\.png"/);
    expect(html(PAGE)).toContain('<meta property="og:image:alt" content="A fixture hero">');
  });

  it('renders the Persona avatar', () => {
    expect(html(PERSONA)).toMatch(/<img[^>]*class="dk-passport__avatar[^"]*"[^>]*alt="The reader"|<img[^>]*alt="The reader"[^>]*class="dk-passport__avatar/);
  });

  it('warns about an image that is not there, and renders no hero for it', () => {
    expect(build.output).toMatch(/\[dk:image\] \S*undated\.md: hero_image \S*nowhere\.png was not found/);
    expect(build.output.match(/\[dk:image\][^\n]*nowhere\.png/g)).toHaveLength(1);
    expect(html(MISSING)).not.toContain('class="dk-hero');
  });
});
