/**
 * Frontmatter errors that name the fix (#480), in the gate and in the build.
 *
 *  - An unquoted value YAML reads as structure (a `: ` inside it, a leading
 *    indicator) fails to parse; the message names the key and shows the quoted
 *    form. The gate prints it under the parse error; the build's docs loader adds
 *    it to Astro's own frontmatter error (the REAL markdown entry type is used).
 *  - A value that starts with `#` is a YAML comment, so the key is empty; the
 *    gate warns, naming the key and the quoted form.
 *  - An over-long `description` says its length and the limit, in both.
 */
import { TEMP_AND_REPO_ROOT } from './helpers/cli-root';
import { describe, it, expect, beforeEach } from 'vitest';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { z } from 'astro/zod';
import { commentedValueHints, quotingHint, unquotedValues } from '../lib/frontmatter-hints.mjs';
import { docKittyDocsLoader, docKittyFields } from '../lib/schema.ts';
import { restoreInternalEnv } from './helpers/restore-internal-env';

restoreInternalEnv();

const gate = fileURLToPath(new URL('../scripts/validate-frontmatter.mjs', import.meta.url));

const page = (lines: string[]) => ['---', ...lines, '---', '', '# Page', ''].join('\n');
const OK = ['doc_status: active', 'kind: Reference', 'updated: 2026-12-01T00:00:00Z'];
const COLON = page(['title: Colon', 'description: Spec Kitty: the instrument we test, in one sentence of fixture text.', ...OK]);

describe('the hints', () => {
  it('finds a ": " inside a value and each leading indicator, and leaves written-on-purpose values alone', () => {
    const raw = page([
      'title: A: B',
      'a: &x',
      'b: *y',
      'c: !z',
      'd: %p',
      'e: @q',
      'f: `r`',
      'g: "quoted: fine"',
      "h: 'single: fine'",
      'i: [flow, list]',
      'j: >-',
      'k: plain text',
      'l: http://example.test/x',
    ]);
    expect(unquotedValues(raw).map((s) => s.key)).toEqual(['title', 'a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('names the key, the line and the quoted form', () => {
    expect(quotingHint(COLON)).toBe(
      'hint: the value of `description` (line 3) needs quotes, because YAML reads a ": " inside a value as structure. ' +
        'Write it as: description: "Spec Kitty: the instrument we test, in one sentence of fixture text."',
    );
  });

  it('names the suspect nearest before the line the parser stopped at', () => {
    const raw = page(['title: A: B', 'kind: Reference', 'description: C: D']);
    expect(quotingHint(raw, 4)).toMatch(/`description` \(line 4\)/);
    expect(quotingHint(raw, 2)).toMatch(/`title` \(line 2\)/);
  });

  it('a page with no suspect line gets no hint (positive control)', () => {
    expect(quotingHint(page(['title: Plain', ...OK]))).toBeNull();
  });

  it('a commented value is named only when the key parsed empty', () => {
    const raw = page(['title: #1 rule', 'kind: Reference']);
    expect(commentedValueHints(raw, { title: null })).toEqual([
      '`title` (line 2) is empty: YAML reads a value that starts with "#" as a comment. Write it as: title: "#1 rule"',
    ]);
    expect(commentedValueHints(raw, { title: 'set elsewhere' })).toEqual([]);
  });
});

describe('the gate', () => {
  let docs: string;
  beforeEach(() => {
    docs = path.join(mkdtempSync(path.join(tmpdir(), 'dk-hints-')), 'docs');
    mkdirSync(docs);
  });
  const run = () => spawnSync(process.execPath, [gate, ...TEMP_AND_REPO_ROOT, docs], { encoding: 'utf8' });

  it('prints the quoting hint under the parse error', () => {
    writeFileSync(path.join(docs, 'README.md'), COLON);
    const res = run();
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/unparseable frontmatter/);
    expect(res.stderr).toContain('hint: the value of `description` (line 3) needs quotes');
    expect(res.stderr).toContain('description: "Spec Kitty: the instrument we test, in one sentence of fixture text."');
  });

  it('says the length and the limit of an over-long description', () => {
    writeFileSync(path.join(docs, 'README.md'), page(['title: Long', `description: ${'x'.repeat(212)}`, ...OK]));
    const res = run();
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('`description`: 212 characters; the limit is 180');
  });

  it('warns about a value that YAML read as a comment', () => {
    writeFileSync(path.join(docs, 'README.md'), page(['title: Hash', 'description: #1 reason we keep fixtures, as a sentence long enough for the gate.', ...OK]));
    const res = run();
    expect(res.stderr).toContain('`description` (line 3) is empty: YAML reads a value that starts with "#" as a comment.');
  });
});

describe('the build', () => {
  it('the schema says the length and the limit', () => {
    const result = z.object(docKittyFields).safeParse({ description: 'x'.repeat(212) });
    expect(result.success).toBe(false);
    expect(result.error!.issues[0]!.message).toBe('212 characters; the limit is 180');
  });

  it("the docs loader adds the hint to Astro's frontmatter error", async () => {
    // Astro's own `.md` entry type, so the error is the one `astro dev` shows.
    const astroDir = path.dirname(createRequire(import.meta.url).resolve('astro/package.json'));
    const { markdownContentEntryType } = await import(
      pathToFileURL(path.join(astroDir, 'dist/vite-plugin-markdown/content-entry-type.js')).href
    );
    const root = mkdtempSync(path.join(tmpdir(), 'dk-hints-build-'));
    mkdirSync(path.join(root, 'docs'));
    writeFileSync(path.join(root, 'docs', 'README.md'), COLON);
    const context = {
      collection: 'docs',
      store: {
        keys: () => [][Symbol.iterator](),
        values: () => [][Symbol.iterator](),
        entries: () => [][Symbol.iterator](),
        get: () => undefined,
        has: () => false,
        set: () => true,
        delete: () => {},
        clear: () => {},
        addModuleImport: () => {},
        addAssetImports: () => {},
      },
      meta: {},
      logger: { info() {}, warn() {}, error() {}, debug() {} },
      config: { root: pathToFileURL(`${root}/`), srcDir: pathToFileURL(`${root}/src/`), legacy: { collections: false } },
      parseData: async ({ data }: { data: unknown }) => data,
      renderMarkdown: async () => ({ html: '' }),
      generateDigest: (d: unknown) => JSON.stringify(d),
      entryTypes: new Map([['.md', markdownContentEntryType]]),
    };
    const caught = await docKittyDocsLoader({ base: 'docs' })
      .load(context as never)
      .then(() => null, (err: unknown) => err as Error & { hint?: string });
    expect(caught).not.toBeNull();
    expect(caught!.name).toBe('MarkdownError');
    expect(caught!.hint).toContain('hint: the value of `description` (line 3) needs quotes');
  });
});
