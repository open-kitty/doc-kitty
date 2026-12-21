/**
 * The commit a checkout has at HEAD, read from its `.git` files so a test runs no
 * command (SonarCloud S4036). Covers a detached HEAD, a loose ref and a packed
 * ref, in a normal checkout (`.git` is a directory) and in a worktree or
 * submodule checkout, where `.git` is a file holding `gitdir: <path>` (#424). A
 * worktree's git dir names the shared repository in `commondir`; branch refs
 * and `packed-refs` live there.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

function gitDirOf(root: string): string {
  const dotGit = path.join(root, '.git');
  if (statSync(dotGit).isDirectory()) return dotGit;
  const pointer = /^gitdir: (.+)$/m.exec(readFileSync(dotGit, 'utf8'))?.[1]?.trim();
  if (!pointer) throw new Error(`${dotGit} is a file with no "gitdir: <path>" line`);
  return path.resolve(root, pointer);
}

function commonDirOf(gitDir: string): string {
  const file = path.join(gitDir, 'commondir');
  return existsSync(file) ? path.resolve(gitDir, readFileSync(file, 'utf8').trim()) : gitDir;
}

export function checkedOutCommit(root: string): string {
  const gitDir = gitDirOf(root);
  const head = readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
  const ref = /^ref: (.+)$/.exec(head)?.[1];
  if (ref === undefined) return head;
  for (const dir of new Set([gitDir, commonDirOf(gitDir)])) {
    const loose = path.join(dir, ref);
    if (existsSync(loose)) return readFileSync(loose, 'utf8').trim();
  }
  const packed = path.join(commonDirOf(gitDir), 'packed-refs');
  if (!existsSync(packed)) return '';
  return readFileSync(packed, 'utf8').split('\n').find((line) => line.endsWith(` ${ref}`))?.split(' ')[0] ?? '';
}
