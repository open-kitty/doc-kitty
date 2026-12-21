/**
 * Compare two build outputs file by file (#300). Shared by the two-builds checks:
 * `draft-publication-build.test.ts` (two builds of the example with the same
 * settings must be byte-identical) and the consumption suite's
 * `openapi-optin.test.ts` (a build from the merge base against one from HEAD,
 * after its listed masks).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

/** Every file under `root`, as sorted `/`-separated paths relative to it. */
export function listFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else out.push(path.relative(root, full).split(path.sep).join('/'));
    }
  };
  walk(root);
  return out.sort();
}

/**
 * Turns a file's bytes into what is compared. The default compares the bytes as
 * they are; a caller that masks a field must list it where it calls this.
 */
export type DistNormalizer = (bytes: Buffer, relpath: string) => string;

const asIs: DistNormalizer = (bytes) => bytes.toString('latin1');

/**
 * The differences between two build outputs once `normalize` has run on each
 * file: a file in one only, or the first differing offset of a shared file.
 */
export function diffDist(a: string, b: string, normalize: DistNormalizer = asIs): string[] {
  const left = new Set(listFiles(a));
  const right = new Set(listFiles(b));
  const problems: string[] = [];
  for (const k of left) if (!right.has(k)) problems.push(`only in A: ${k}`);
  for (const k of right) if (!left.has(k)) problems.push(`only in B: ${k}`);
  for (const k of left) {
    if (!right.has(k)) continue;
    const x = normalize(readFileSync(path.join(a, k)), k);
    const y = normalize(readFileSync(path.join(b, k)), k);
    if (x !== y) {
      let at = 0;
      while (x[at] === y[at]) at++;
      problems.push(`bytes differ: ${k} @${at} A=${JSON.stringify(x.slice(at, at + 50))} B=${JSON.stringify(y.slice(at, at + 50))}`);
    }
  }
  return problems;
}
