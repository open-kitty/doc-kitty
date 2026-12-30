/**
 * #278 / ADR-0102 — `vocabulary.types.add` and `vocabulary.kinds.add`: a charter
 * declares its own page types and kinds, so the frontmatter gate stops warning
 * about them. A `type` that a registered section declares counts as declared for
 * the pages in that section.
 */
import { TEMP_AND_REPO_ROOT } from './helpers/cli-root';
import { afterEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { DOC_TYPES, KINDS, parseCharter, parseVocabulary } from '../lib/vocabulary-core.mjs';
import { resolveGovernance } from '../lib/vocabulary-loader.mjs';
import { computeEffectiveCharter } from '../lib/effective-charter.mjs';

const validatorPath = fileURLToPath(new URL('../scripts/validate-frontmatter.mjs', import.meta.url));

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});

function docsTree(files: Record<string, string>): string {
  const docs = path.join(mkdtempSync(path.join(tmpdir(), 'dk-vocab-add-')), 'docs');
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
    description: 'A page that exists to exercise the vocabulary a charter adds to the canon.',
    doc_status: 'active',
    updated: '2026-12-01T00:00:00Z',
    kind: 'Reference',
    ...fields,
  });
}

/** Run the shipped gate on a docs root; `out` is stdout and stderr together. */
function gate(docs: string): { status: number | null; out: string } {
  const run = spawnSync(process.execPath, [validatorPath, ...TEMP_AND_REPO_ROOT, docs], { encoding: 'utf8' });
  return { status: run.status, out: run.stdout + run.stderr };
}

describe('the charter axis', () => {
  it('resolves the known set: canonical first, then the added terms, sorted and without duplicates', () => {
    const charter = parseCharter('vocabulary:\n  types:\n    add: [Rule, Decision, Rule]\n  kinds:\n    add: [Card]\n');
    expect(charter.knownTypes).toEqual([...DOC_TYPES, 'Decision', 'Rule']);
    expect(charter.knownKinds).toEqual([...KINDS, 'Card']);
  });

  it('is the canonical set when nothing is added', () => {
    const charter = parseCharter('');
    expect(charter.knownTypes).toEqual([...DOC_TYPES]);
    expect(charter.knownKinds).toEqual([...KINDS]);
  });

  const BAD = [
    { name: 'a canonical type', body: 'types:\n    add: [Guide]', message: /"types\.add" lists "Guide", which is already canonical/ },
    { name: 'a canonical kind', body: 'kinds:\n    add: [Reference]', message: /"kinds\.add" lists "Reference", which is already canonical/ },
    { name: 'a term that is also forbidden', body: 'types:\n    add: [Saga]\n    forbidden: [Saga]', message: /"types\.add" lists "Saga", which "types\.forbidden" bans/ },
    { name: 'a term that is also aliased away', body: 'types:\n    add: [Saga]\n    aliases: { Saga: Feature }', message: /"types\.add" lists "Saga", which "types\.aliases" rewrites/ },
    { name: 'a scalar', body: 'types:\n    add: Decision', message: /"types\.add" must be a list of terms/ },
    { name: 'an entry that is not text', body: 'kinds:\n    add: [3]', message: /"kinds\.add" entries must be non-empty strings/ },
    { name: 'an empty entry', body: "kinds:\n    add: ['']", message: /"kinds\.add" entries must be non-empty strings/ },
  ];
  for (const { name, body, message } of BAD) {
    it(`fails at load, naming the file and the key, on ${name}`, () => {
      const charter = `vocabulary:\n  ${body}\n`;
      expect(() => parseCharter(charter, '_meta/charter.yaml')).toThrow(message);
      expect(() => parseCharter(charter, '_meta/charter.yaml')).toThrow(/^_meta\/charter\.yaml: /);
    });
  }

  it('works in a legacy vocabulary.yaml too, as aliases and forbidden do', () => {
    expect(parseVocabulary('types:\n  add: [Decision]\n').knownTypes).toContain('Decision');
    const docs = docsTree({ '_meta/vocabulary.yaml': 'types:\n  add: [Decision]\n' });
    expect(resolveGovernance(docs, { emitDeprecation: false }).knownTypes).toContain('Decision');
  });
});

describe('the effective charter', () => {
  it('shows the added terms, and keeps its old shape without them', () => {
    const added = docsTree({ '_meta/charter.yaml': 'vocabulary:\n  types:\n    add: [Rule, Decision]\n' });
    expect(computeEffectiveCharter(added).types).toEqual({ aliases: {}, forbidden: [], add: ['Decision', 'Rule'] });
    expect(computeEffectiveCharter(added).kinds).toEqual({ aliases: {}, forbidden: [] });
  });
});

describe('the frontmatter gate', () => {
  it('accepts an added type and kind without a warning', () => {
    const docs = docsTree({
      '_meta/charter.yaml': 'vocabulary:\n  types:\n    add: [Decision]\n  kinds:\n    add: [Card]\n',
      'notes/a.md': page({ type: 'Decision', kind: 'Card' }),
    });
    const { status, out } = gate(docs);
    expect(status).toBe(0);
    expect(out).not.toContain('canonical set');
  });

  it('still warns on a term nobody added, and lists the added ones as allowed', () => {
    const docs = docsTree({
      '_meta/charter.yaml': 'vocabulary:\n  types:\n    add: [Decision]\n  kinds:\n    add: [Card]\n',
      'notes/a.md': page({ type: 'Decison', kind: 'Crad' }),
    });
    const { status, out } = gate(docs);
    expect(status).toBe(0);
    expect(out).toContain(`\`type: Decison\` is not in the known set (${[...DOC_TYPES, 'Decision'].join(', ')})`);
    expect(out).toContain(`\`kind: Crad\` is not in the known set (${[...KINDS, 'Card'].join(', ')})`);
  });

  it('warns exactly as before when the charter adds nothing', () => {
    const { out } = gate(docsTree({ 'notes/a.md': page({ type: 'Decision', kind: 'Card' }) }));
    expect(out).toContain(`\`type: Decision\` is not in the canonical set (${DOC_TYPES.join(', ')})`);
    expect(out).toContain(`\`kind: Card\` is not in the canonical set (${KINDS.join(', ')})`);
  });

  const SECTIONS =
    'sections:\n  entries:\n    - { id: decisions, label: Decisions, order: 10, type: Decision }\n    - { id: rules, label: Rules, order: 20, type: Rule }\n';

  it("takes a registered section's own type as declared, in that section only", () => {
    const docs = docsTree({
      '_meta/charter.yaml': SECTIONS,
      'decisions/a.md': page({ type: 'Decision' }),
      'rules/b.md': page({ type: 'Decision' }),
    });
    const lines = gate(docs).out.split('\n').filter((l) => l.includes('type: Decision'));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('rules/b.md');
  });

  it('warns, and does not crash, in a folder named like an object member', () => {
    const { status, out } = gate(docsTree({ 'constructor/a.md': page({ type: 'Decision' }) }));
    expect(out).toContain('`type: Decision` is not in the canonical set');
    expect(status).toBe(0);
  });

  it('says an added type is in the wrong section, like a canonical one', () => {
    const docs = docsTree({
      '_meta/charter.yaml': 'vocabulary:\n  types:\n    add: [Decision, Rule]\n',
      '_meta/sections.yaml': 'sections:\n  - { id: rules, label: Rules, order: 20, type: Rule }\n',
      'rules/b.md': page({ type: 'Decision' }),
    });
    expect(gate(docs).out).toContain('`type: Decision` but path suggests `Rule`');
  });

  it('fails the run when the charter adds a canonical value', () => {
    const { status, out } = gate(
      docsTree({ '_meta/charter.yaml': 'vocabulary:\n  types:\n    add: [Guide]\n', 'notes/a.md': page({}) }),
    );
    expect(status).not.toBe(0);
    expect(out).toContain('"types.add" lists "Guide"');
  });
});
