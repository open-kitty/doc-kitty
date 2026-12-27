/**
 * `--root` for a test that runs a `dockitty-*` command on temp files and on
 * repository fixtures at once (#457). Every command confines its path arguments
 * to the project root, the working directory by default. These tests are about
 * something else, and their paths sit under the OS temp directory and under the
 * repository, so they pass the nearest directory that holds both. The
 * containment itself is tested in cli-paths.test.ts and cli-path-containment.test.ts.
 */
import { realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = realpathSync(fileURLToPath(new URL('../../..', import.meta.url)));

/** The nearest directory that holds both `a` and `b` (absolute, real). */
export function commonAncestor(a: string, b: string): string {
  const x = a.split(path.sep);
  const y = b.split(path.sep);
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i++;
  return x.slice(0, i).join(path.sep) || path.parse(a).root;
}

export const TEMP_AND_REPO_ROOT = ['--root', commonAncestor(realpathSync(tmpdir()), REPO)];
