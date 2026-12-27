/**
 * How `validate-catalog.mjs` reads the catalog files (#435, #439): through the
 * shared catalog reader (`yaml-catalog.mjs`), as the build reads them.
 *
 *  - The bibliography and tools catalogs give the same records with and without
 *    a leading `---`, with a closing `...`, a BOM and CRLF line ends; a second
 *    YAML document fails with a message naming the file and the line.
 *  - An empty consumer measures catalog is a warning, printed before the
 *    unknown-id problems it causes; a non-empty one warns nothing.
 */
import { TEMP_AND_REPO_ROOT } from './helpers/cli-root';
import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateRoot } from '../scripts/validate-catalog.mjs';
import { clearMeasuresCatalogCache } from '../lib/measures-loader.mjs';
import { parseYamlCatalog } from '../lib/yaml-catalog.mjs';

const script = fileURLToPath(new URL('../scripts/validate-catalog.mjs', import.meta.url));

const BIB = '- id: alpha\n  title: Alpha\n  url: https://example.test/a\n- id: beta\n  title: Beta\n  url: https://example.test/b\n';
const TOOLS = '- id: hammer\n  name: Hammer\n  url: https://example.test/h\n';

/** A page that cites every record, so a lost record is an unresolved id. */
const PAGE = `---
title: Cites everything
description: A fixture page that cites every bibliography and tools record.
doc_status: active
kind: Reference
external_references:
  - { type: biblio, id: alpha }
  - { type: biblio, id: beta }
  - { type: tool, id: hammer }
---

# Cites everything
`;

/** A docs root with the given `_meta` files and pages. */
function rootWith(meta: Record<string, string>, pages: Record<string, string> = { 'README.md': PAGE }): string {
  const root = mkdtempSync(path.join(tmpdir(), 'dk-catalog-'));
  mkdirSync(path.join(root, '_meta'));
  for (const [name, text] of Object.entries(meta)) writeFileSync(path.join(root, '_meta', name), text);
  for (const [name, text] of Object.entries(pages)) writeFileSync(path.join(root, name), text);
  return root;
}

function check(root: string) {
  const problems: string[] = [];
  const warnings: string[] = [];
  const counts = validateRoot(root, problems, { warnings });
  return { problems, warnings, counts };
}

beforeEach(() => clearMeasuresCatalogCache());

describe('the bibliography and tools catalogs read as the build reads them (#435)', () => {
  const crlf = (s: string) => s.replace(/\n/g, '\r\n');
  for (const [name, wrap] of [
    ['plain', (s: string) => s],
    ['a leading ---', (s: string) => `---\n${s}`],
    ['--- … ...', (s: string) => `---\n${s}...\n`],
    ['a byte order mark before ---', (s: string) => `\uFEFF---\n${s}`],
    ['CRLF line ends', crlf],
    ['BOM, ---, CRLF together', (s: string) => `\uFEFF${crlf(`---\n${s}`)}`],
  ] as const) {
    it(`every record resolves: ${name}`, () => {
      const { problems, counts } = check(rootWith({ 'bibliography.yaml': wrap(BIB), 'tools.yaml': wrap(TOOLS) }));
      expect(problems).toEqual([]);
      expect(counts.citations).toBe(3);
    });
  }

  it('a second YAML document fails, naming the file and the line', () => {
    const root = rootWith({ 'bibliography.yaml': `---\n${BIB}---\n`, 'tools.yaml': TOOLS });
    const { problems } = check(root);
    const file = path.relative('.', path.join(root, '_meta', 'bibliography.yaml'));
    expect(problems[0]).toBe(
      `${file}: holds more than one YAML document (a second one starts at line 8). ` +
        'A catalog is one YAML list: remove the `---` at line 8, or end the list with `...` instead.',
    );
  });

  it('a file that is not a list still fails as before', () => {
    const { problems } = check(rootWith({ 'bibliography.yaml': 'alpha: 1\n', 'tools.yaml': TOOLS }));
    expect(problems[0]).toMatch(/bibliography\.yaml: catalog file must be a YAML list of records, got object$/);
  });

  // The build reads these catalogs with Astro's file() loader. Where that loader
  // cannot load a file, the gate fails it too, rather than reading records the
  // build never sees.
  it('a byte order mark in front of a plain list fails, as it fails in the build', () => {
    const { problems } = check(rootWith({ 'bibliography.yaml': `\uFEFF${BIB}`, 'tools.yaml': TOOLS }));
    expect(problems[0]).toMatch(/bibliography\.yaml: cannot be parsed \(/);
  });

  it('a file holding only `---` fails: the build cannot load it', () => {
    const { problems } = check(rootWith({ 'bibliography.yaml': '---\n', 'tools.yaml': TOOLS }));
    expect(problems[0]).toMatch(/bibliography\.yaml: holds only a document marker \(`---`\) and no records/);
  });

  it('a date-like id fails: the build takes only a string id', () => {
    const tools = '- id: 2026-01-01\n  name: Dated\n  url: https://example.test/d\n';
    const { problems } = check(rootWith({ 'bibliography.yaml': BIB, 'tools.yaml': tools }));
    expect(problems).toContainEqual(expect.stringMatching(/tools\.yaml: record id "2026-01-01T00:00:00\.000Z" is not a string; quote it/));
  });

  it('a quoted date-like id is a string and registers (positive control)', () => {
    const tools = '- id: "2026-01-01"\n  name: Dated\n  url: https://example.test/d\n';
    const { problems } = check(rootWith({ 'bibliography.yaml': BIB, 'tools.yaml': tools }));
    expect(problems.filter((p) => /not a string/.test(p))).toEqual([]);
  });

  it('an empty catalog file has no records, as before', () => {
    const { problems } = check(rootWith({ 'bibliography.yaml': '# none yet\n', 'tools.yaml': TOOLS }));
    expect(problems).toEqual([
      expect.stringMatching(/no bibliography entry for id "alpha"/),
      expect.stringMatching(/no bibliography entry for id "beta"/),
    ]);
  });
});

describe('an empty consumer measures catalog (#439)', () => {
  const CLASSIFIED = PAGE.replace('external_references:', 'tom_classification:\n  - accountability\nexternal_references:');

  for (const [name, text] of [
    ['empty', ''],
    ['`---` only', '---\n'],
    ['comment only', '# to do\n'],
  ] as const) {
    it(`warns that it replaces the shipped default (${name})`, () => {
      const { problems, warnings } = check(rootWith({ 'bibliography.yaml': BIB, 'tools.yaml': TOOLS, 'measures.yaml': text }));
      expect(problems).toEqual([]);
      expect(warnings).toEqual([expect.stringMatching(/measures\.yaml: has no records\. A consumer catalog replaces the shipped default catalog/)]);
    });
  }

  it('the CLI prints the warning before the unknown-id problem it causes', () => {
    const root = rootWith({ 'bibliography.yaml': BIB, 'tools.yaml': TOOLS, 'measures.yaml': '' }, { 'README.md': CLASSIFIED });
    const res = spawnSync(process.execPath, [script, ...TEMP_AND_REPO_ROOT, root], { encoding: 'utf8' });
    expect(res.status).toBe(1);
    const warning = res.stderr.indexOf('has no records');
    const unknown = res.stderr.indexOf('unknown measure id "accountability"');
    expect(warning).toBeGreaterThan(-1);
    expect(unknown).toBeGreaterThan(warning);
  });

  it('a non-empty consumer catalog warns nothing (positive control)', () => {
    const measures = '- id: accountability\n  label: A\n  nature: organisational\n  frameworks: [{ framework: f, ref: "1" }]\n';
    const root = rootWith({ 'bibliography.yaml': BIB, 'tools.yaml': TOOLS, 'measures.yaml': measures }, { 'README.md': CLASSIFIED });
    const { problems, warnings } = check(root);
    expect(problems).toEqual([]);
    expect(warnings).toEqual([]);
  });
});

describe('the shared reader', () => {
  it('names a parse error without the library hint', () => {
    expect(parseYamlCatalog('- a\n- b: c: d\n').problem).toMatch(/^cannot be parsed \(/);
    expect(parseYamlCatalog('- a\n---\n- b\n').problem).not.toMatch(/parseAllDocuments/);
  });

  it('an unknown option exits 2 instead of being read as a root', () => {
    const res = spawnSync(process.execPath, [script, ...TEMP_AND_REPO_ROOT, '--bogus'], { encoding: 'utf8' });
    expect(res.status).toBe(2);
    expect(res.stderr).toMatch(/unknown option --bogus/);
  });
});
