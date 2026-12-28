/** Which art a title backdrop shows (ADR-0097, #562), without a build. */
import { describe, expect, it } from 'vitest';
import { resolveTitleBackdrop, safeObjectPosition } from '../lib/title-backdrop.js';

const table = { 'guides/assets/art.png': 'ART' };
const context = (over: Partial<Parameters<typeof resolveTitleBackdrop<string>>[1]> = {}) => {
  const log: string[] = [];
  return { log, ctx: { filePath: '../docs/guides/a.md', docsDir: '../docs', table, fallback: 'DEFAULT', warn: (m: string) => log.push(m), ...over } };
};

describe('resolveTitleBackdrop', () => {
  it('is plain, silently, without the field', () => {
    const { log, ctx } = context();
    expect(resolveTitleBackdrop(undefined, ctx)).toBeUndefined();
    expect(log).toEqual([]);
  });
  it('takes the default for true', () => {
    expect(resolveTitleBackdrop(true, context().ctx)).toEqual({ image: 'DEFAULT', source: 'default' });
  });
  it('is plain and warns for true with no default', () => {
    const { log, ctx } = context({ fallback: undefined, filePath: '../docs/guides/b.md' });
    expect(resolveTitleBackdrop(true, ctx)).toBeUndefined();
    expect(log).toEqual(['[dk:title-backdrop] ../docs/guides/b.md: title_backdrop is true, but the site and theme set no assets.titleBackdrop, so the title is plain']);
  });
  it('resolves page art below docsDir, with alt and position', () => {
    expect(resolveTitleBackdrop({ src: './assets/art.png', alt: 'Art', position: 'center 30%' }, context().ctx)).toEqual({
      image: 'ART',
      source: 'page',
      alt: 'Art',
      position: 'center 30%',
    });
  });
  it('drops an empty alt, so the image stays decorative', () => {
    expect(resolveTitleBackdrop({ src: './assets/art.png', alt: ' ' }, context().ctx)).toEqual({ image: 'ART', source: 'page' });
  });
  it('is plain and warns for art that is not there, or not page-relative', () => {
    const { log, ctx } = context({ filePath: '../docs/guides/c.md' });
    expect(resolveTitleBackdrop({ src: './assets/none.png' }, ctx)).toBeUndefined();
    expect(resolveTitleBackdrop({ src: 'https://cdn.example/x.png' }, ctx)).toBeUndefined();
    expect(log).toEqual([
      '[dk:title-backdrop] ../docs/guides/c.md: title_backdrop.src ../docs/guides/assets/none.png was not found, so the title is plain',
      '[dk:title-backdrop] ../docs/guides/c.md: title_backdrop.src https://cdn.example/x.png is not a page-relative image, so the title is plain',
    ]);
  });
  it('ignores, with a warning, a position that is not an object-position value', () => {
    const { log, ctx } = context({ filePath: '../docs/guides/d.md' });
    expect(resolveTitleBackdrop({ src: './assets/art.png', position: 'top; color: red' }, ctx)).toEqual({ image: 'ART', source: 'page' });
    expect(log).toHaveLength(1);
  });
});

describe('safeObjectPosition', () => {
  it.each(['center', 'left top', '25% 75%', 'right 1.5rem bottom 10px'])('lets %s through', (v) => {
    expect(safeObjectPosition(v)).toBe(v);
  });
  it.each(['', 'top;color:red', 'url(x)', 'calc(1px)', '"x"', 'banana', 'foo bar', '10', 'left top right bottom center'])('drops %j', (v) => {
    expect(safeObjectPosition(v)).toBeUndefined();
  });
});

describe('the frontmatter gate on a page with both a hero and a backdrop', () => {
  it('accepts it, and says where the hero renders', async () => {
    const { validate } = await import('../scripts/validate-frontmatter.mjs');
    const data = {
      title: 'Both',
      description: 'A page with both a hero image and a title backdrop, for the advisory warning.',
      doc_status: 'active',
      updated: '2026-12-28',
      type: 'Context',
      kind: 'Reference',
      hero_image: { src: './a.png', alt: 'A' },
      title_backdrop: true,
    };
    const { problems, warnings } = validate('context/both.md', data);
    expect(problems).toEqual([]);
    expect(warnings.some((w: string) => w.includes('the hero figure renders below the opener'))).toBe(true);
    const { warnings: alone } = validate('context/one.md', { ...data, hero_image: undefined });
    expect(alone.some((w: string) => w.includes('hero figure'))).toBe(false);
  });
});
