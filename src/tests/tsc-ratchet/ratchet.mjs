#!/usr/bin/env node
/**
 * The toolkit's own TypeScript gate, with a shrink-only baseline (#416).
 *
 * `tsc --noEmit -p src` carried errors when it was first gated, so the gate
 * compares against `baseline.json`: the count of errors per file and error code
 * (line numbers move with every edit, so they are not part of the key).
 *
 *   node src/tests/tsc-ratchet/ratchet.mjs           check (the gate)
 *   node src/tests/tsc-ratchet/ratchet.mjs --update  lower the baseline to today
 *
 * The check fails on any (file, code) whose count is above the baseline: a new
 * error. It also fails when the baseline is above today's count, so a fix is
 * locked in by `--update` in the same change and cannot come back unseen.
 * `--update` only lowers counts; it refuses to raise one or add a key. Raising
 * the baseline is a hand edit of `baseline.json`, visible in review.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, '../..');
const BASELINE = path.join(HERE, 'baseline.json');

/**
 * Error counts keyed `<file> <code>` from `tsc --pretty false` output.
 *
 * @param {string} output
 * @returns {Record<string, number>}
 */
export function countErrors(output) {
  /** @type {Record<string, number>} */
  const counts = {};
  for (const line of output.split('\n')) {
    const m = /^(.+?)\(\d+,\d+\): error (TS\d+):/.exec(line);
    if (!m) continue;
    const key = `${m[1].split(path.sep).join('/')} ${m[2]}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return sortKeys(counts);
}

/**
 * @param {Record<string, number>} baseline
 * @param {Record<string, number>} actual
 * @returns {{ grown: string[], shrunk: string[] }}
 */
export function compare(baseline, actual) {
  const grown = [];
  const shrunk = [];
  for (const key of Object.keys({ ...baseline, ...actual }).sort()) {
    const was = baseline[key] ?? 0;
    const now = actual[key] ?? 0;
    if (now > was) grown.push(`${key}: ${was} → ${now}`);
    else if (now < was) shrunk.push(`${key}: ${was} → ${now}`);
  }
  return { grown, shrunk };
}

/** @param {Record<string, number>} counts */
function sortKeys(counts) {
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/** @param {Record<string, number>} counts */
const total = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);

function runTsc() {
  const tsc = path.join(SRC, 'node_modules', 'typescript', 'bin', 'tsc');
  const res = spawnSync(process.execPath, [tsc, '--noEmit', '--pretty', 'false', '-p', 'tsconfig.json'], {
    cwd: SRC,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.error) throw res.error;
  const output = `${res.stdout}${res.stderr}`;
  // Exit 0 (clean) or 2 (errors reported); anything else is tsc itself failing.
  if (res.status !== 0 && res.status !== 2) throw new Error(`tsc exited ${res.status}:\n${output}`);
  if (res.status === 2 && !/error TS\d+:/.test(output)) throw new Error(`tsc reported no parsable errors:\n${output}`);
  return countErrors(output);
}

function main() {
  const update = process.argv.includes('--update');
  /** @type {Record<string, number>} */
  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')).errors;
  const actual = runTsc();
  const { grown, shrunk } = compare(baseline, actual);
  const report = (title, lines) => lines.length && console.error(`${title}\n${lines.map((l) => `  ${l}`).join('\n')}`);
  if (grown.length) {
    report('[tsc-ratchet] new TypeScript errors in src (file code: baseline → now):', grown);
    console.error(`Run \`pnpm --filter @open-kitty/doc-toolkit exec tsc --noEmit\` to see them.`);
    process.exit(1);
  }
  if (update) {
    writeFileSync(BASELINE, `${JSON.stringify({ total: total(actual), errors: actual }, null, 2)}\n`);
    console.log(`[tsc-ratchet] baseline lowered from ${total(baseline)} to ${total(actual)} error(s).`);
    return;
  }
  if (shrunk.length) {
    report('[tsc-ratchet] fewer errors than the baseline (file code: baseline → now):', shrunk);
    console.error('Lock the fix in: node src/tests/tsc-ratchet/ratchet.mjs --update');
    process.exit(1);
  }
  console.log(`[tsc-ratchet] ok: ${total(actual)} error(s), none above the baseline.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
