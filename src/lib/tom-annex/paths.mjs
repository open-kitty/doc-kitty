// @ts-check
/**
 * Containment for the `dockitty-tom-annex` command (#401). The rule now lives in
 * `../cli-paths.mjs`, which every `dockitty-*` command uses (#457); this module
 * keeps the names #401 exported.
 *
 * @module tom-annex/paths
 */

import { realpathSync } from 'node:fs';
import path from 'node:path';
import { leavesRoot, realPathOf } from '../cli-paths.mjs';

export { leavesRoot, realPathOf };

/**
 * Resolve a path argument against the working directory and return its real
 * path, or `undefined` when it leaves the working directory.
 *
 * @param {string} value the argument as given
 * @param {string} [cwd] the working directory
 * @returns {{ root: string, real: string | undefined }}
 */
export function resolveInside(value, cwd = process.cwd()) {
  const root = realpathSync(cwd);
  const real = realPathOf(path.resolve(cwd, value));
  return { root, real: leavesRoot(path.relative(root, real)) ? undefined : real };
}
