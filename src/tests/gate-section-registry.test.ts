/**
 * #603 — the frontmatter gate and the page templates derive a page's `type` from
 * the section registry that governs the site: the charter's `sections` when it
 * declares them, else `_meta/sections.yaml`. The same registry and the same
 * pages must give the same verdict from either file.
 */
import { TEMP_AND_REPO_ROOT } from './helpers/cli-root';
import { afterEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { siteDocType } from '../lib/operating-model-templates.mjs';

const validatorPath = fileURLToPath(new URL('../scripts/validate-frontmatter.mjs', import.meta.url));

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});

function docsTree(files: Record<string, string>): string {
  const docs = path.join(mkdtempSync(path.join(tmpdir(), 'dk-gate-sections-')), 'docs');
  dirs.push(path.dirname(docs));
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(docs, rel);
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, text, 'utf8');
  }
  return docs;
}

function page(fields: Record<string, unknown>): string {
  return matter.stringify('Body.\n', {
    title: 'A page',
    description: 'A page that exists to exercise the section type the gate derives for it.',
    doc_status: 'active',
    updated: '2026-12-01T00:00:00Z',
    kind: 'Reference',
    ...fields,
  });
}

/** The gate's exit code and its findings, without the parts that name the temp folder. */
function gate(docs: string): { status: number | null; findings: string[] } {
  const run = spawnSync(process.execPath, [validatorPath, ...TEMP_AND_REPO_ROOT, docs], { encoding: 'utf8' });
  const findings = (run.stdout + run.stderr)
    .split('\n')
    .map((line) => line.replace(/^([✖⚠]) .*\/docs\//u, '$1 '))
    .filter((line) => /^([✖⚠] \w+\/|\s+- )/u.test(line));
  return { status: run.status, findings };
}

const ENTRIES = [
  '- { id: rules, label: Rules, order: 1, type: Guide }',
  '- { id: work, label: Work, order: 2, type: Plan, subtypes: [{ match: runs, type: Runbook }] }',
];
const IN_CHARTER = `sections:\n  entries:\n${ENTRIES.map((e) => `    ${e}\n`).join('')}`;
const IN_LEGACY = `sections:\n${ENTRIES.map((e) => `  ${e}\n`).join('')}`;

const PAGES = {
  'rules/right.md': page({ type: 'Guide' }),
  'rules/wrong.md': page({ type: 'ADR' }),
  'rules/none.md': page({}),
  'work/runs/right.md': page({ type: 'Runbook' }),
  'work/runs/wrong.md': page({ type: 'Plan' }),
};

describe('the frontmatter gate', () => {
  it('gives charter sections the same verdict as sections.yaml', () => {
    const charter = gate(docsTree({ '_meta/charter.yaml': IN_CHARTER, ...PAGES }));
    const legacy = gate(docsTree({ '_meta/sections.yaml': IN_LEGACY, ...PAGES }));
    expect(charter).toEqual(legacy);
    expect(charter.status).toBe(0);
    expect(charter.findings).toEqual([
      '⚠ rules/wrong.md: `type: ADR` but path suggests `Guide`',
      '⚠ work/runs/wrong.md: `type: Plan` but path suggests `Runbook`',
    ]);
  });

  it('fails a page without a type when its charter section has a forbidden one', () => {
    const vocabulary = 'vocabulary:\n  types:\n    forbidden: [Guide]\n';
    const pages = { 'rules/none.md': page({}) };
    const charter = gate(docsTree({ '_meta/charter.yaml': vocabulary + IN_CHARTER, ...pages }));
    const legacy = gate(docsTree({ '_meta/charter.yaml': vocabulary, '_meta/sections.yaml': IN_LEGACY, ...pages }));
    expect(charter).toEqual(legacy);
    expect(charter.status).not.toBe(0);
    expect(charter.findings.join('\n')).toContain('`type: Guide` is forbidden by the vocabulary override');
  });

  it('warns, and does not crash, in a folder named like an object member', () => {
    const pages = { 'constructor/a.md': page({ type: 'Saga' }), 'constructor/b.md': page({}) };
    const charter = gate(docsTree({ '_meta/charter.yaml': IN_CHARTER, ...pages }));
    const legacy = gate(docsTree({ '_meta/sections.yaml': IN_LEGACY, ...pages }));
    expect(charter).toEqual(legacy);
    expect(charter.status).toBe(0);
    expect(charter.findings).toEqual([expect.stringContaining('constructor/a.md: `type: Saga` is not in the canonical set')]);
  });

  it('lets the charter win when both files register sections', () => {
    const { findings } = gate(
      docsTree({
        '_meta/charter.yaml': IN_CHARTER,
        '_meta/sections.yaml': 'sections:\n  - { id: rules, label: Rules, order: 1, type: ADR }\n',
        'rules/a.md': page({ type: 'ADR' }),
      }),
    );
    expect(findings).toEqual(['⚠ rules/a.md: `type: ADR` but path suggests `Guide`']);
  });
});

describe('siteDocType (the page templates)', () => {
  it('derives the same type from either registry', () => {
    for (const files of [{ '_meta/charter.yaml': IN_CHARTER }, { '_meta/sections.yaml': IN_LEGACY }] as Record<string, string>[]) {
      const docs = docsTree(files);
      expect(siteDocType('rules/a.md', docs)).toBe('Guide');
      expect(siteDocType('work/runs/a.md', docs)).toBe('Runbook');
    }
  });
});
