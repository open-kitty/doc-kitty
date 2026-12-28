/** The docs image table's walk and codegen (#561), without a build. */
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { generateDocImagesSource, listDocImages } from '../lib/doc-images.js';

const root = mkdtempSync(path.join(tmpdir(), 'dk-doc-images-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
for (const rel of ['a.png', 'guides/assets/b.JPG', '.obsidian/c.webp', 'guides/notes.md', '_meta/d.png', 'node_modules/e.png', 'x.svg', 'dist/f.png', '../shared/art/g.png']) {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), '');
}
// A linked art folder, as a monorepo shares one; and a link back up, which must not loop.
symlinkSync(path.join(root, '../shared/art'), path.join(root, 'linked'));
symlinkSync(root, path.join(root, 'guides/loop'));

describe('listDocImages', () => {
  it('lists every raster image, sorted, without dot folders or node_modules, following links once', () => {
    expect(listDocImages(root)).toEqual(['_meta/d.png', 'a.png', 'dist/f.png', 'guides/assets/b.JPG', 'linked/g.png']);
  });
  it('leaves out the top-level folders it is told to skip (the build output of a root docs folder)', () => {
    expect(listDocImages(root, new Set(['dist']))).toEqual(['_meta/d.png', 'a.png', 'guides/assets/b.JPG', 'linked/g.png']);
  });
  it('walks a docs folder that is itself a dot folder', () => {
    expect(listDocImages(path.join(root, '.obsidian'))).toEqual(['c.webp']);
  });
  it('lists nothing for a folder that does not exist', () => {
    expect(listDocImages(path.join(root, 'nope'))).toEqual([]);
  });
});

describe('generateDocImagesSource', () => {
  it('imports each image by absolute path and keys it below docsDir', () => {
    const source = generateDocImagesSource('/site/docs', '../docs', ['a.png', 'g/b.png']);
    expect(source).toContain('import __dk_img_0 from "/site/docs/a.png";');
    expect(source).toContain('import __dk_img_1 from "/site/docs/g/b.png";');
    expect(source).toContain('export const docsDir = "../docs";');
    expect(source).toContain('  "g/b.png": __dk_img_1,');
  });
  it('exports an empty table for a tree with no images', () => {
    expect(generateDocImagesSource('/site/docs', 'docs', [])).toContain('export const docImages = {};');
  });
});
