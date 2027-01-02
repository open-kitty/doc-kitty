/**
 * Privacy boundary: Signal Box conversations must never reach Doc Kitty's
 * documentation builds or knowledge indexes. Nothing in the toolkit, the MCP
 * package, the site or the example may import or reference the package, and
 * the package itself never writes under a docs/ tree.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SKIP = new Set(['node_modules', 'dist', '.astro', '.beoe-cache']);

function* files(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith('dist-') || name.startsWith('.dk-test')) continue;
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* files(p);
    else if (/\.(m?[jt]sx?|astro|json|mjs|cjs|ya?ml)$/.test(name)) yield p;
  }
}

describe('privacy boundary', () => {
  for (const dir of ['src', 'mcp', 'site', 'example']) {
    it(`${dir}/ has no import of or reference to signal-box`, () => {
      const offenders = [...files(path.join(ROOT, dir))].filter((f) => /signal-box|signal_box/i.test(readFileSync(f, 'utf8')));
      expect(offenders.map((f) => path.relative(ROOT, f))).toEqual([]);
    });
  }

  it('the package source never names a docs/ output path or writes files', () => {
    for (const f of files(path.join(ROOT, 'signal-box', 'src'))) {
      const text = readFileSync(f, 'utf8');
      expect(text, f).not.toMatch(/\b(writeFile|appendFile|createWriteStream|mkdir)\w*\(/);
      expect(text, f).not.toMatch(/['"`][^'"`]*\bdocs\//);
    }
  });

  it('no workspace package depends on it', () => {
    for (const dir of ['src', 'mcp', 'site', 'example']) {
      const pkg = JSON.parse(readFileSync(path.join(ROOT, dir, 'package.json'), 'utf8')) as Record<string, Record<string, string>>;
      const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
      expect(Object.keys(deps)).not.toContain('@open-kitty/doc-kitty-signal-box');
    }
  });
});
