/**
 * The shared containment rule every `dockitty-*` command uses (#457):
 * `--root` taken out of the arguments, and a path argument confined to the
 * project root by its real path. The pure `leavesRoot` cases, POSIX and
 * Windows, stay in tom-annex-paths.test.ts, which now runs on this module.
 * The commands themselves are tested in cli-path-containment.test.ts.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { PathArgumentError, confine, confineAll, isInside, printable, realPathOf, takeRoot } from '../lib/cli-paths.mjs';

const base = realpathSync(mkdtempSync(path.join(tmpdir(), 'dk-cli-paths-')));
const project = path.join(base, 'proj');
const outside = path.join(base, 'out');
mkdirSync(path.join(project, 'docs'), { recursive: true });
mkdirSync(outside);
writeFileSync(path.join(project, 'docs', 'a.md'), '');
symlinkSync(outside, path.join(project, 'escape'), 'dir');
symlinkSync(project, path.join(base, 'alias'), 'dir');
afterAll(() => rmSync(base, { recursive: true, force: true }));

describe('takeRoot', () => {
  it('defaults to the working directory, as a real path, and leaves the rest in order', () => {
    expect(takeRoot(['a', '--x', 'b'], path.join(base, 'alias'))).toEqual({ root: project, args: ['a', '--x', 'b'] });
  });

  it('takes --root <dir> and --root=<dir> from anywhere, once', () => {
    expect(takeRoot(['a', '--root', 'docs', 'b'], project)).toEqual({ root: path.join(project, 'docs'), args: ['a', 'b'] });
    expect(takeRoot(['--root=..'], project).root).toBe(base);
    expect(() => takeRoot(['--root=docs', '--root', '..'], project)).toThrow('give --root once');
  });

  it('refuses a missing value and a --root that is not a directory', () => {
    expect(() => takeRoot(['--root'], project)).toThrow(PathArgumentError);
    expect(() => takeRoot(['--root', '--x'], project)).toThrow('--root needs a value');
    expect(() => takeRoot(['--root='], project)).toThrow('--root needs a value');
    expect(() => takeRoot(['--root', 'docs/a.md'], project)).toThrow('is not a directory');
    expect(() => takeRoot(['--root', 'nope'], project)).toThrow('is not a directory');
  });
});

describe('confine', () => {
  it('accepts a path inside, existing or not, and returns it resolved, not as a real path', () => {
    expect(confine(project, '--docs', 'docs', project)).toBe(path.join(project, 'docs'));
    expect(confine(project, '--out', 'new/dir/x.json', project)).toBe(path.join(project, 'new/dir/x.json'));
    expect(confine(project, '--docs', path.join(base, 'alias', 'docs'), project)).toBe(path.join(base, 'alias', 'docs'));
    expect(confine(project, '.', '.', project)).toBe(project);
  });

  it('refuses .., an absolute path elsewhere, and a sibling that shares the prefix', () => {
    mkdirSync(`${project}-sibling`, { recursive: true });
    for (const value of ['..', '../out', outside, '/', `${project}-sibling/x`]) {
      expect(() => confine(project, '--dist', value, project), value).toThrow(PathArgumentError);
    }
  });

  it('refuses a directory symlink that leads out, also for a file that does not exist yet', () => {
    expect(isInside(project, 'escape', project)).toBe(false);
    expect(isInside(project, 'escape/new/x.json', project)).toBe(false);
    expect(realPathOf(path.join(project, 'escape', 'new', 'x.json'))).toBe(path.join(outside, 'new', 'x.json'));
  });

  it('refuses a dangling symlink as the final component, whose target is outside', () => {
    // map.json -> ../out/new.json, which does not exist yet: writing map.json creates it.
    symlinkSync(path.join('..', 'out', 'new.json'), path.join(project, 'map.json'));
    expect(realPathOf(path.join(project, 'map.json'))).toBe(path.join(outside, 'new.json'));
    expect(isInside(project, 'map.json', project)).toBe(false);
    expect(() => confine(project, '--out', 'map.json', project)).toThrow('--out map.json is outside the project root');
  });

  it('refuses a dangling symlink as a directory component, through a chain of links', () => {
    // gen -> hop -> ../out/gen (missing): gen/x.json would land in out/gen/x.json.
    symlinkSync(path.join('..', 'out', 'gen'), path.join(project, 'hop'));
    symlinkSync('hop', path.join(project, 'gen'));
    expect(realPathOf(path.join(project, 'gen', 'x.json'))).toBe(path.join(outside, 'gen', 'x.json'));
    expect(isInside(project, 'gen/x.json', project)).toBe(false);
  });

  it('accepts a dangling symlink whose target stays inside, and refuses a symlink loop', () => {
    symlinkSync('later.json', path.join(project, 'soon.json'));
    expect(confine(project, '--out', 'soon.json', project)).toBe(path.join(project, 'soon.json'));
    symlinkSync('loop-b', path.join(project, 'loop-a'));
    symlinkSync('loop-a', path.join(project, 'loop-b'));
    expect(isInside(project, 'loop-a/x.json', project)).toBe(false);
    expect(() => confine(project, '--out', 'loop-a', project)).toThrow('--out loop-a is outside the project root');
  });

  it('names the argument and the root, and says how to widen it', () => {
    expect(() => confine(project, '--out', '../out', project)).toThrow(
      `--out ../out is outside the project root ${project}. Run the command from the project root, or pass --root <dir>.`,
    );
  });

  it('negative control: --root widened to the parent accepts the same path', () => {
    const { root } = takeRoot(['--root', '..'], project);
    expect(confine(root, '--out', '../out', project)).toBe(outside);
  });
});

describe('confineAll', () => {
  it('skips absent values, walks lists, and stops at the first one outside', () => {
    expect(() => confineAll(project, [['--a', undefined], ['--b', null], ['<root>', ['docs', 'docs/a.md']]], project)).not.toThrow();
    expect(() => confineAll(project, [['<root>', ['docs', '../out']], ['--c', 'docs']], project)).toThrow(/^<root> \.\.\/out /);
  });
});

describe('printable (log lines, S8689)', () => {
  it('escapes control characters, so an argument cannot forge a log line', () => {
    expect(printable('a\nb')).toBe('a\\u000ab');
    expect(printable('x\u001b[31m')).toBe('x\\u001b[31m');
    expect(printable('plain/päth')).toBe('plain/päth');
  });

  it('is applied to the echoed argument', () => {
    expect(() => confine(project, '--out', '../a\nb', project)).toThrow('--out ../a\\u000ab is outside');
  });
});
