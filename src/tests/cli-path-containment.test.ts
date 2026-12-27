/**
 * #457: every `dockitty-*` command keeps its path arguments inside the project
 * root, the working directory or `--root`, compared as real paths. Each command
 * runs here as a user runs it: a child process, in a throwaway project.
 *
 * For each bin in src/package.json, and each of its path arguments:
 *  - a path outside the project exits 2, names the argument, and touches nothing;
 *  - `--root` set to a directory that holds the path lets it through;
 *  - a project reached through a symlink still accepts a path inside it.
 * The checks look only for the containment refusal. A command may still fail
 * for another reason (an empty dist, a missing config), which is not what
 * these tests are about.
 *
 * The one exception is `dockitty-skills --target`: an explicit choice of any
 * directory, by design. Its `--harness` root is confined.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import manifest from '../package.json' with { type: 'json' };

const PKG = fileURLToPath(new URL('..', import.meta.url));
const REFUSED = /outside the (?:project|repository) root|outside the working directory/;

/** `O` in an argument stands for the outside directory, `P` for the project as reached through a symlink. */
type Case = { arg: string; argv: string[] };
type Bin = { script: string; cases: Case[]; inside: string[]; env?: Record<string, string>; refusedStatus?: number };

const O = '\u0000O';
const P = '\u0000P';
const c = (arg: string, ...argv: string[]): Case => ({ arg, argv });

const BINS: Record<string, Bin> = {
  'dockitty-validate-frontmatter': {
    script: 'validate-frontmatter.mjs',
    cases: [c('<root>', O), c('--astro-config', 'docs', '--astro-config', `${O}/a.mjs`), c('--exclude', 'docs', '--exclude', O)],
    inside: [`${P}/docs`],
  },
  'dockitty-check-links': {
    script: 'check-links.mjs',
    cases: [
      c('<root>', O),
      c('--astro-config', 'docs', '--astro-config', `${O}/a.mjs`),
      c('--exclude', 'docs', '--exclude', O),
      c('--site-root', 'docs', '--site-root', O),
      c('--env-dir', 'docs', '--env-dir', O),
    ],
    inside: [`${P}/docs`],
  },
  'dockitty-assert-no-broken-links': {
    script: 'assert-no-broken-links.mjs',
    cases: [c('<distDir>', O), c('--docs', 'dist', '--docs', O), c('--astro-config', 'dist', '--docs', 'docs', '--astro-config', `${O}/a.mjs`)],
    inside: [`${P}/dist`],
  },
  'dockitty-check-redirect-coverage': {
    script: 'check-redirect-coverage.mjs',
    cases: [
      c('<baseline-file>', `${O}/b.txt`, 'dist'),
      c('<dist-dir>', 'b.txt', O),
      c('--redirects', 'b.txt', 'dist', '--redirects', `${O}/r.json`),
      c('--docs', 'b.txt', 'dist', '--docs', O),
      c('--astro-config', 'b.txt', 'dist', '--astro-config', `${O}/a.mjs`),
      c('--declared-redirects', 'b.txt', 'dist', '--declared-redirects', `${O}/r.json`),
      c('--site-root', 'b.txt', 'dist', '--site-root', O),
      c('--env-dir', 'b.txt', 'dist', '--env-dir', O),
    ],
    inside: [`${P}/b.txt`, `${P}/dist`],
  },
  'dockitty-generate-legacy-redirects': {
    script: 'generate-legacy-redirects.mjs',
    cases: [c('<baseline-file>', `${O}/b.txt`), c('--overrides', 'b.txt', '--overrides', `${O}/r.json`), c('--out', 'b.txt', '--out', `${O}/map.json`)],
    inside: [`${P}/b.txt`],
  },
  'dockitty-validate-catalog': {
    script: 'validate-catalog.mjs',
    cases: [c('<root>', O), c('--astro-config', 'docs', '--astro-config', `${O}/a.mjs`)],
    inside: [`${P}/docs`],
  },
  'dockitty-adr-index': {
    script: 'generate-adr-index.mjs',
    cases: [
      c('--dir', '--check-ids', '--dir', O),
      c('--readme', '--check', '--dir', 'docs/adr', '--readme', `${O}/README.md`),
      c('--docs-root', '--check-ids', '--dir', 'docs/adr', '--docs-root', O),
      c('--docs', '--check-ids', '--dir', 'docs/adr', '--docs', O),
    ],
    inside: ['--check-ids', '--dir', `${P}/docs/adr`],
  },
  'dockitty-new-doc': {
    script: 'new-doc.mjs',
    cases: [c('--base', 'guides/x', '--base', O), c('--astro-config', 'guides/x', '--astro-config', `${O}/a.mjs`)],
    inside: ['guides/x', '--base', `${P}/docs`],
  },
  'dockitty-scaffold': {
    script: 'scaffold.mjs',
    cases: [c('[base]', O), c('--astro-config', 'docs', '--astro-config', `${O}/a.mjs`), c('--sections', 'docs', '--sections', '../../out')],
    inside: [`${P}/docs`],
  },
  'dockitty-generate-feature-pages': {
    script: 'generate-feature-pages.mjs',
    cases: [
      c('--sources', '--sources', O, '--check'),
      c('--docs', '--sources', 'features', '--docs', O, '--check'),
      c('--source-root', '--sources', 'features', '--source-root', O, '--check'),
      c('--astro-config', '--sources', 'features', '--astro-config', `${O}/a.mjs`, '--check'),
    ],
    inside: ['--sources', `${P}/features`, '--check'],
  },
  'dockitty-export-okf': {
    script: 'export-okf.mjs',
    cases: [c('--dist', '--dist', O), c('--graph', '--graph', `${O}/g.json`), c('--docs', '--docs', O), c('--out', '--out', O)],
    inside: ['--out', `${P}/okf`],
  },
  'dockitty-assert-plantuml-no-remote-include': {
    script: 'assert-plantuml-no-remote-include.mjs',
    cases: [c('--astro-config', '--print-declared', '--astro-config', `${O}/a.mjs`)],
    inside: ['--print-declared', '--astro-config', `${P}/a.mjs`],
  },
  'dockitty-plantuml-guard': {
    script: 'plantuml-guard-bin.mjs',
    cases: [c('--astro-config', '--astro-config', `${O}/a.mjs`)],
    inside: ['--astro-config', `${P}/a.mjs`],
  },
  'dockitty-assert-diagrams': { script: 'assert-diagrams.mjs', cases: [c('<dist>', O)], inside: ['dist'] },
  'dockitty-read-pack': {
    script: 'read-pack.mjs',
    cases: [c('<dir>', O), c('--charter-lock', 'pack', '--charter-lock', `${O}/lock.yaml`), c('--contract', 'pack', '--contract', O)],
    inside: [`${P}/pack`],
  },
  'dockitty-tom-annex': {
    script: 'tom-annex.mjs',
    cases: [c('--dist', '--dist', O, '--hub', 'hub.md'), c('--snapshot', '--dist', 'dist', '--snapshot', `${O}/s.json`), c('--hub', '--dist', 'dist', '--hub', `${O}/hub.md`)],
    inside: ['--dist', `${P}/dist`, '--hub', `${P}/hub.md`],
  },
  'dockitty-pdf': {
    script: 'dockitty-pdf.mjs',
    cases: [c('--dist', '--dist', O, '--base', '/'), c('--out', '--dist', 'dist', '--base', '/', '--out', O)],
    inside: ['--dist', `${P}/dist`, '--base', '/'],
  },
  'dockitty-assert-pdf': { script: 'assert-pdf-artifacts.mjs', cases: [c('<dist>', O)], inside: ['dist'] },
  'dockitty-assert-pdf-determinism': {
    script: 'assert-pdf-determinism.mjs',
    cases: [c('<dist>', O, '--base', '/')],
    inside: [`${P}/dist`, '--base', '/'],
  },
  'dockitty-skills': {
    script: 'skills-install.mjs',
    // `.claude` is a symlink to the outside directory in the project (see beforeAll).
    cases: [c('--harness', 'install', '--harness', 'claude', '--dry-run')],
    // Its refusals exit 1, as before #457 (skills-install.test.ts pins it).
    refusedStatus: 1,
    inside: ['install', '--harness', 'agents', '--dry-run'],
  },
};

let base: string; // real
let project: string;
let outside: string;
let viaLink: string;

beforeAll(() => {
  base = realpathSync(mkdtempSync(path.join(tmpdir(), 'dk-contain-')));
  project = path.join(base, 'proj');
  outside = path.join(base, 'out');
  viaLink = path.join(base, 'link');
  for (const d of ['docs/adr', 'dist', 'features', 'pack']) mkdirSync(path.join(project, d), { recursive: true });
  writeFileSync(path.join(project, 'b.txt'), '/a/\n');
  writeFileSync(path.join(project, 'docs/adr/README.md'), '# ADRs\n');
  mkdirSync(outside);
  writeFileSync(path.join(outside, 'keep.txt'), 'outside\n');
  symlinkSync(outside, path.join(project, '.claude'));
  symlinkSync(project, viaLink);
});
afterAll(() => rmSync(base, { recursive: true, force: true }));

function run(bin: Bin, argv: string[], cwd: string) {
  const args = argv.map((a) => a.replaceAll(O, outside).replaceAll(P, viaLink));
  const env: NodeJS.ProcessEnv = { ...process.env, ...bin.env };
  delete env.SOURCE_DATE_EPOCH;
  const res = spawnSync(process.execPath, [path.join(PKG, 'scripts', bin.script), ...args], { cwd, encoding: 'utf8', env, timeout: 60_000 });
  return { status: res.status, out: `${res.stdout}${res.stderr}` };
}

describe('every bin command is covered here', () => {
  it('lists exactly the bins of src/package.json', () => {
    expect(Object.keys(BINS).sort()).toEqual(Object.keys(manifest.bin).sort());
    for (const [name, bin] of Object.entries(BINS)) expect(manifest.bin[name as keyof typeof manifest.bin], name).toBe(`./scripts/${bin.script}`);
  });
});

describe('writes the commands derive from a path, not only the arguments', () => {
  it('dockitty-scaffold refuses a default section folder that is a symlink out, and writes nothing outside', () => {
    const site = path.join(project, 'scaffold-site');
    mkdirSync(path.join(site, 'docs'), { recursive: true });
    symlinkSync(outside, path.join(site, 'docs', 'guides'), 'dir');
    const before = readdirSync(outside, { recursive: true });
    const r = run(BINS['dockitty-scaffold'], [path.join(site, 'docs')], project);
    expect(r.status, r.out).toBe(2);
    expect(r.out).toMatch(REFUSED);
    expect(readdirSync(outside, { recursive: true })).toEqual(before);
  });

  it('dockitty-pdf refuses a pdf/ output folder that is a symlink out', () => {
    const dist = path.join(project, 'pdf-dist');
    mkdirSync(dist, { recursive: true });
    symlinkSync(outside, path.join(dist, 'pdf'), 'dir');
    const r = run(BINS['dockitty-pdf'], ['--dist', dist, '--base', '/'], project);
    expect(r.status, r.out).toBe(2);
    expect(r.out).toMatch(REFUSED);
  });

  it('dockitty-generate-legacy-redirects refuses an --out that is a dangling symlink out, and creates nothing', () => {
    // map.json -> ../out/new.json, which does not exist yet (the reproduction of the review).
    const site = path.join(project, 'dangling-site');
    mkdirSync(site);
    writeFileSync(path.join(site, 'b.txt'), '/a.html\n');
    symlinkSync(path.join('..', '..', 'out', 'new.json'), path.join(site, 'map.json'));
    const r = run(BINS['dockitty-generate-legacy-redirects'], ['b.txt', '--out', 'map.json'], site);
    expect(r.status, r.out).toBe(2);
    expect(r.out).toMatch(REFUSED);
    expect(r.out).toContain('--out');
    expect(readdirSync(outside)).not.toContain('new.json');
  });

  it('dockitty-generate-legacy-redirects refuses an --out under a dangling directory symlink out', () => {
    const site = path.join(project, 'dangling-dir-site');
    mkdirSync(site);
    writeFileSync(path.join(site, 'b.txt'), '/a.html\n');
    symlinkSync(path.join('..', '..', 'out', 'gen'), path.join(site, 'gen'));
    const r = run(BINS['dockitty-generate-legacy-redirects'], ['b.txt', '--out', 'gen/map.json'], site);
    expect(r.status, r.out).toBe(2);
    expect(r.out).toMatch(REFUSED);
    expect(readdirSync(outside)).not.toContain('gen');
  });

  it('dockitty-read-pack takes --root as its --repo-root, and refuses both at once', () => {
    const bin = BINS['dockitty-read-pack'];
    expect(run(bin, [O, '--root', base], project).out).not.toMatch(REFUSED);
    expect(run(bin, [O], project).out).toMatch(REFUSED);
    const both = run(bin, [`${P}/pack`, '--root', base, '--repo-root', base], project);
    expect(both.status).toBe(2);
    expect(both.out).toContain('not both');
  });
});

describe.each(Object.entries(BINS))('%s', (_name, bin) => {
  it.each(bin.cases.map((k) => [k.arg, k] as const))('refuses %s outside the project: exit 2, the argument named, nothing touched', (arg, k) => {
    const before = readdirSync(outside, { recursive: true });
    const r = run(bin, k.argv, project);
    expect(r.status, r.out).toBe(bin.refusedStatus ?? 2);
    expect(r.out).toMatch(REFUSED);
    expect(r.out).toContain(arg);
    expect(readdirSync(outside, { recursive: true })).toEqual(before);
  });

  it.each(bin.cases.map((k) => [k.arg, k] as const))('accepts %s with --root set to a directory that holds it', (_arg, k) => {
    const flag = bin.script === 'read-pack.mjs' ? '--repo-root' : '--root';
    // generate-feature-pages resolves its paths from its own --root, so it gets the base too.
    const r = run(bin, [...k.argv, flag, base], project);
    expect(r.out).not.toMatch(REFUSED);
  });

  it('accepts a path inside a project reached through a symlink', () => {
    // The paths go through the link (`P`). Compared as written, link/docs is not
    // under the real project; compared as real paths, it is.
    const r = run(bin, bin.inside, viaLink);
    expect(r.out).not.toMatch(REFUSED);
  });
});
