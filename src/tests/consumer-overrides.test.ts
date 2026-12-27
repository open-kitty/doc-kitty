/**
 * The toolkit-maintained security override set (#506). One set, in three
 * places that must stay equal:
 *  - `dockitty.consumerOverrides` in the toolkit's package.json (shipped, so a
 *    consumer or a tool can read it from the installed package);
 *  - the workspace's own `overrides` in pnpm-workspace.yaml, so the toolkit's
 *    sites build with what it tells consumers to use;
 *  - the block in docs/guides/consumer-setup.md that consumers copy.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { parse } from 'yaml';
import toolkit from '../package.json' with { type: 'json' };

const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url)), 'utf8');
const shipped = (toolkit as { dockitty: { consumerOverrides: Record<string, string> } }).dockitty.consumerOverrides;

function documented(): Record<string, string> {
  const guide = read('docs/guides/consumer-setup.md');
  const block = /<!-- dockitty:consumer-overrides -->\s*```yaml\n([\s\S]*?)```\s*<!-- \/dockitty:consumer-overrides -->/.exec(guide);
  expect(block, 'the marked override block in consumer-setup.md').not.toBeNull();
  return (parse(block![1]) as { overrides: Record<string, string> }).overrides;
}

describe('the consumer override set (#506)', () => {
  it('is the same in the package, the workspace and the guide', () => {
    expect((parse(read('pnpm-workspace.yaml')) as { overrides: unknown }).overrides).toEqual(shipped);
    expect(documented()).toEqual(shipped);
  });

  it('replaces only versions below a fix: every key is scoped with "<"', () => {
    // An unscoped override would also move a patched version, or a future major.
    for (const key of Object.keys(shipped)) expect(key, key).toMatch(/^(@[^/]+\/)?[^@]+@<\d+\.\d+\.\d+$/);
  });

  it('took effect in the workspace lockfile: no version below a fix is resolved', async () => {
    const lock = read('pnpm-lock.yaml');
    for (const key of Object.keys(shipped)) {
      const [, name, below] = /^(.+)@<(.+)$/.exec(key)!;
      const versions = [...lock.matchAll(new RegExp(`^  '?${name.replace(/[/.]/g, '\\$&')}@(\\d+\\.\\d+\\.\\d+)'?:$`, 'gm'))].map((m) => m[1]);
      expect(versions.length, `${name} is in the lockfile`).toBeGreaterThan(0);
      const lt = (a: string, b: string) => {
        const [x, y] = [a.split('.').map(Number), b.split('.').map(Number)];
        for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i];
        return false;
      };
      expect(versions.filter((v) => lt(v, below)), `${name} below ${below}`).toEqual([]);
    }
  });
});
