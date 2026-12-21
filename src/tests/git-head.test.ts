/**
 * `checkedOutCommit` (#424): the packs corpus test reads the open-packs checkout's
 * HEAD without running git. Every layout is built in a temp directory by hand.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkedOutCommit } from './helpers/git-head';

const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const dirs: string[] = [];
function tmp(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'dk-git-head-'));
  dirs.push(dir);
  return dir;
}
function write(file: string, text: string): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('checkedOutCommit', () => {
  it('reads a detached HEAD in a .git directory', () => {
    const root = tmp();
    write(path.join(root, '.git', 'HEAD'), `${A}\n`);
    expect(checkedOutCommit(root)).toBe(A);
  });

  it('reads a loose ref, then a packed ref, in a .git directory', () => {
    const root = tmp();
    write(path.join(root, '.git', 'HEAD'), 'ref: refs/heads/main\n');
    write(path.join(root, '.git', 'packed-refs'), `# pack-refs with: peeled\n${B} refs/heads/main\n`);
    expect(checkedOutCommit(root)).toBe(B);
    write(path.join(root, '.git', 'refs', 'heads', 'main'), `${A}\n`);
    expect(checkedOutCommit(root)).toBe(A);
  });

  it('follows a gitdir: file (submodule) to a detached HEAD', () => {
    const root = tmp();
    const gitDir = path.join(root, 'outer', '.git', 'modules', 'packs');
    write(path.join(gitDir, 'HEAD'), `${A}\n`);
    const checkout = path.join(root, 'outer', 'packs');
    write(path.join(checkout, '.git'), `gitdir: ../.git/modules/packs\n`);
    expect(checkedOutCommit(checkout)).toBe(A);
  });

  it('follows a worktree gitdir: file and its commondir to a packed branch ref', () => {
    const root = tmp();
    const main = path.join(root, 'main', '.git');
    write(path.join(main, 'packed-refs'), `${B} refs/heads/topic\n`);
    const wtGit = path.join(main, 'worktrees', 'wt');
    write(path.join(wtGit, 'HEAD'), 'ref: refs/heads/topic\n');
    write(path.join(wtGit, 'commondir'), '../..\n');
    const checkout = path.join(root, 'wt');
    write(path.join(checkout, '.git'), `gitdir: ${wtGit}\n`);
    expect(checkedOutCommit(checkout)).toBe(B);
    write(path.join(main, 'refs', 'heads', 'topic'), `${A}\n`);
    expect(checkedOutCommit(checkout)).toBe(A);
  });

  it('fails with the reason on a .git file without a gitdir line', () => {
    const root = tmp();
    write(path.join(root, '.git'), 'nonsense\n');
    expect(() => checkedOutCommit(root)).toThrow(/no "gitdir: <path>" line/);
  });
});
