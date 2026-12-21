/**
 * The toolkit's TypeScript ratchet (#416): how `tsc` output is counted and
 * compared with the shrink-only baseline. The gate itself runs in `pnpm typecheck`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { compare, countErrors } from './tsc-ratchet/ratchet.mjs';

const OUTPUT = [
  "lib/a.ts(1,2): error TS2345: Argument of type 'x' is not assignable.",
  "lib/a.ts(9,1): error TS2345: Argument of type 'y' is not assignable.",
  'lib/a.ts(3,3): error TS7006: Parameter e implicitly has an any type.',
  "tests/b (copy).test.ts(4,5): error TS2339: Property 'p' does not exist.",
  "  Type 'x' is missing the following properties: a, b",
  'Found 4 errors in 2 files.',
].join('\n');

describe('tsc ratchet', () => {
  it('counts errors per file and code, ignoring line numbers and continuation lines', () => {
    expect(countErrors(OUTPUT)).toEqual({
      'lib/a.ts TS2345': 2,
      'lib/a.ts TS7006': 1,
      'tests/b (copy).test.ts TS2339': 1,
    });
  });

  it('reports a new error, and a new key, as grown', () => {
    expect(compare({ 'a TS1': 1 }, { 'a TS1': 2, 'b TS2': 1 })).toEqual({
      grown: ['a TS1: 1 → 2', 'b TS2: 0 → 1'],
      shrunk: [],
    });
  });

  it('reports a fixed error as shrunk, so the baseline must be lowered with it', () => {
    expect(compare({ 'a TS1': 2, 'b TS2': 1 }, { 'a TS1': 1 })).toEqual({
      grown: [],
      shrunk: ['a TS1: 2 → 1', 'b TS2: 1 → 0'],
    });
  });

  it('a moved error (same file and code, new line) is no change', () => {
    const moved = OUTPUT.replace('(9,1)', '(90,1)');
    expect(compare(countErrors(OUTPUT), countErrors(moved))).toEqual({ grown: [], shrunk: [] });
  });

  it('the committed baseline is consistent: its total is the sum of its counts', () => {
    const baseline = JSON.parse(readFileSync(new URL('./tsc-ratchet/baseline.json', import.meta.url), 'utf8'));
    const sum = Object.values(baseline.errors as Record<string, number>).reduce((a, b) => a + b, 0);
    expect(baseline.total).toBe(sum);
    expect(Object.values(baseline.errors).every((n) => Number.isInteger(n) && (n as number) > 0)).toBe(true);
  });
});
