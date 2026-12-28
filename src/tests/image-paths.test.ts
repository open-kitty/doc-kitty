import { describe, it, expect } from 'vitest';
import {
  isAbsoluteOrRemote,
  pagePathInDocs,
  resolveDocImageKey,
  lookupDocImage,
  warnMissingImage,
  pickShareImage,
} from '../components/slots/image-paths.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Unit coverage for the framework-agnostic path math behind the WP03
// optimized-image slots (dk:page-hero + dk:head share). The Astro-coupled
// glob/optimize wiring is exercised by the example build; this pins the pure
// resolution rules the slots depend on.

describe('isAbsoluteOrRemote', () => {
  it('flags http(s) and protocol-relative URLs', () => {
    expect(isAbsoluteOrRemote('https://cdn.example/x.png')).toBe(true);
    expect(isAbsoluteOrRemote('http://cdn.example/x.png')).toBe(true);
    expect(isAbsoluteOrRemote('//cdn.example/x.png')).toBe(true);
  });
  it('flags site-absolute (public/) and data URLs', () => {
    expect(isAbsoluteOrRemote('/social/card.png')).toBe(true);
    expect(isAbsoluteOrRemote('data:image/png;base64,AAAA')).toBe(true);
  });
  it('treats a page-relative path as not absolute/remote', () => {
    expect(isAbsoluteOrRemote('./assets/hero.png')).toBe(false);
    expect(isAbsoluteOrRemote('assets/hero.png')).toBe(false);
    expect(isAbsoluteOrRemote('../shared/hero.png')).toBe(false);
  });
});

describe('pagePathInDocs', () => {
  it.each([
    ['docs/guides/a.md', 'docs', 'guides/a.md'],
    ['../docs/guides/a.md', '../docs', 'guides/a.md'],
    ['.build/docs/guides/a.md', '.build/docs', 'guides/a.md'],
    ['guides/a.md', '', 'guides/a.md'],
    ['./docs/README.md', 'docs/', 'README.md'],
  ])('%s below %s is %s', (file, dir, expected) => {
    expect(pagePathInDocs(file, dir)).toBe(expected);
  });
  it('is null for a page outside the docs folder', () => {
    expect(pagePathInDocs('src/pages/x.md', 'docs')).toBeNull();
    expect(pagePathInDocs('docs/a.md', '../docs')).toBeNull();
  });
});

describe('resolveDocImageKey', () => {
  it('resolves a ./-relative src against the page folder, below docsDir', () => {
    expect(resolveDocImageKey('./assets/hero.png', 'docs/architecture/overview.md', 'docs')).toBe('architecture/assets/hero.png');
    expect(resolveDocImageKey('./assets/hero.png', '../docs/architecture/overview.md', '../docs')).toBe('architecture/assets/hero.png');
    expect(resolveDocImageKey('./assets/hero.png', '.build/docs/governance.md', '.build/docs')).toBe('assets/hero.png');
  });
  it('resolves a bare-relative src (no leading ./)', () => {
    expect(resolveDocImageKey('assets/hero.png', 'docs/guides/getting-started.md', 'docs')).toBe('guides/assets/hero.png');
  });
  it('honours ../ segments inside the tree', () => {
    expect(resolveDocImageKey('../shared/hero.png', 'docs/guides/getting-started.md', 'docs')).toBe('shared/hero.png');
  });
  it('is null when src climbs out of the docs tree', () => {
    expect(resolveDocImageKey('../../x.png', 'docs/guides/a.md', 'docs')).toBeNull();
  });
  it('is null for an absolute/remote src (nothing to optimize)', () => {
    expect(resolveDocImageKey('/social/card.png', 'docs/a/b.md', 'docs')).toBeNull();
    expect(resolveDocImageKey('https://cdn/x.png', 'docs/a/b.md', 'docs')).toBeNull();
  });
  it('is null when filePath is unavailable', () => {
    expect(resolveDocImageKey('./assets/hero.png', undefined, 'docs')).toBeNull();
  });
});

describe('lookupDocImage', () => {
  const table = { 'guides/assets/hero.png': 'HERO' };
  it('finds a colocated image', () => {
    expect(lookupDocImage('./assets/hero.png', '../docs/guides/a.md', '../docs', table)).toEqual({ image: 'HERO' });
  });
  it('passes an absolute or remote src through verbatim', () => {
    expect(lookupDocImage('https://cdn/x.png', 'docs/guides/a.md', 'docs', table)).toEqual({ verbatim: 'https://cdn/x.png' });
  });
  it('names where it looked when the image is not there', () => {
    expect(lookupDocImage('./assets/no.png', '../docs/guides/a.md', '../docs', table)).toEqual({ missing: '../docs/guides/assets/no.png' });
    expect(lookupDocImage('../../no.png', 'docs/guides/a.md', 'docs', table)).toEqual({ missing: '../../no.png' });
  });
});

describe('warnMissingImage', () => {
  it('logs one message per page, field and path', () => {
    const log: string[] = [];
    const push = (m: string) => log.push(m);
    warnMissingImage('docs/a.md', 'hero_image', 'docs/x.png', push);
    warnMissingImage('docs/a.md', 'hero_image', 'docs/x.png', push);
    warnMissingImage('docs/a.md', 'social_thumb', 'docs/x.png', push);
    expect(log).toEqual([
      '[dk:image] docs/a.md: hero_image docs/x.png was not found, so it is not shown',
      '[dk:image] docs/a.md: social_thumb docs/x.png was not found, so it is not shown',
    ]);
  });
});

describe('pickShareImage (#180: never an SVG card)', () => {
  const png = { src: '/hero.png', format: 'png' };
  const pageSvg = { src: '/hero.svg', format: 'svg' };
  const themePng = { src: '/social-card.png', format: 'png' };
  const themeSvg = { src: '/social-card.svg', format: 'svg' };
  const toolkit = { src: '/social-default.png', format: 'png' };

  it('passes a raster image through unchanged, without a warning', () => {
    const r = pickShareImage({ image: png, alt: 'Hero', siteDefault: themePng, toolkitDefault: toolkit, siteTitle: 'Docs' });
    expect(r).toEqual({ image: png, alt: 'Hero' });
  });
  it('falls a page SVG back to the site default, with the site title as alt and a warning', () => {
    const r = pickShareImage({ image: pageSvg, alt: 'Hero', siteDefault: themePng, toolkitDefault: toolkit, siteTitle: 'Docs' });
    expect(r.image).toBe(themePng);
    expect(r.alt).toBe('Docs');
    expect(r.warning).toMatch(/is an SVG/);
  });
  it('falls an SVG site default (and a page SVG under it) back to the toolkit default, never throwing', () => {
    for (const image of [themeSvg, pageSvg]) {
      const r = pickShareImage({ image, alt: 'x', siteDefault: themeSvg, toolkitDefault: toolkit, siteTitle: 'Docs' });
      expect(r.image).toBe(toolkit);
      expect(r.warning).toMatch(/assets\.socialImage to a PNG/);
    }
  });
});

describe('spec-kitty theme share card (#180)', () => {
  const assets = new URL('../themes/spec-kitty/assets/', import.meta.url);
  it('ships a 1200x630 PNG rasterized from the pinned SVG source', () => {
    const png = readFileSync(new URL('social-card.png', assets));
    // PNG IHDR: width and height are big-endian uint32s at bytes 16 and 20.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    // Editing the SVG source without regenerating the PNG fails here: re-rasterize
    // social-card.png at 1200x630, then update this hash.
    const svgHash = createHash('sha256').update(readFileSync(new URL('social-card.svg', assets))).digest('hex');
    expect(svgHash).toBe('d04ebfed87c53f53a5df7ccc0a1758a183336604592c24339364857330d3569e');
  });
});

