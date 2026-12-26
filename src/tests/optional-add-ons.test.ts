/**
 * The optional add-ons (`starlight-openapi`, `@astrojs/markdown-satteri`,
 * `playwright`) are not declared peers: GitHub Packages drops
 * `peerDependenciesMeta`, so a declared optional peer installs for every site.
 * Two things the peer gave are done by `lib/optional-add-ons.mjs` instead, and
 * pinned here: the add-on is looked up from the SITE first, then from the
 * toolkit, and a version other than the pin is a warning, never an error.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  addOnRequires,
  checkAddOnVersions,
  installedAddOnVersion,
  optionalAddOnPins,
  requireAddOn,
} from '../lib/optional-add-ons.mjs';
import { resolveDiagramMode } from '../lib/integrations/diagrams.js';

const PKG_DIR = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(readFileSync(path.join(PKG_DIR, 'package.json'), 'utf8'));

let tmp: string;
let site: string;
let toolkitDir: string;
let toolkitUrl: string;

/** A fake installed package: `<dir>/node_modules/<name>` exporting `exports`. */
function fakePackage(dir: string, name: string, version: string, body: string): void {
  const pkg = path.join(dir, 'node_modules', ...name.split('/'));
  mkdirSync(pkg, { recursive: true });
  writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name, version, main: 'index.js' }));
  writeFileSync(path.join(pkg, 'index.js'), body);
}

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), 'dk-addons-'));
  site = path.join(tmp, 'site');
  toolkitDir = path.join(tmp, 'store', 'toolkit');
  mkdirSync(site, { recursive: true });
  mkdirSync(path.join(toolkitDir, 'lib'), { recursive: true });
  writeFileSync(path.join(site, 'package.json'), '{"name":"site"}');
  toolkitUrl = pathToFileURL(path.join(toolkitDir, 'lib', 'optional-add-ons.mjs')).href;
});
afterEach(() => rmSync(tmp, { recursive: true, force: true }));

describe('the pins', () => {
  it('come from dockitty.optionalPeers in the toolkit package.json', () => {
    expect(optionalAddOnPins()).toEqual(manifest.dockitty.optionalPeers);
    expect(Object.keys(optionalAddOnPins()).sort()).toEqual(['@astrojs/markdown-satteri', 'playwright', 'starlight-openapi']);
  });
});

describe('lookup order: the site first, then the toolkit', () => {
  it('lists the site require before the toolkit require', () => {
    fakePackage(site, 'dk-fake-addon', '1.0.0', "module.exports = 'site';");
    fakePackage(toolkitDir, 'dk-fake-addon', '1.0.0', "module.exports = 'toolkit';");
    const [first, second] = addOnRequires({ root: site, toolkit: toolkitUrl });
    expect(first('dk-fake-addon')).toBe('site');
    expect(second('dk-fake-addon')).toBe('toolkit');
  });

  it('loads the site copy when both have one', () => {
    fakePackage(site, 'dk-fake-addon', '1.0.0', "module.exports = 'site';");
    fakePackage(toolkitDir, 'dk-fake-addon', '1.0.0', "module.exports = 'toolkit';");
    expect(requireAddOn('dk-fake-addon', { root: site, toolkit: toolkitUrl })).toBe('site');
  });

  it('finds an add-on only the site has (pnpm hoist=false, a monorepo site package)', () => {
    fakePackage(site, 'dk-fake-addon', '1.0.0', "module.exports = 'site';");
    expect(requireAddOn('dk-fake-addon', { root: site, toolkit: toolkitUrl })).toBe('site');
  });

  it('falls back to the toolkit, and accepts a file: URL root (Astro config.root)', () => {
    fakePackage(toolkitDir, 'dk-fake-addon', '1.0.0', "module.exports = 'toolkit';");
    expect(requireAddOn('dk-fake-addon', { root: pathToFileURL(site + '/'), toolkit: toolkitUrl })).toBe('toolkit');
  });

  it('throws when neither has it', () => {
    expect(() => requireAddOn('dk-fake-addon', { root: site, toolkit: toolkitUrl })).toThrow(/dk-fake-addon/);
  });

  it('build-mode diagrams detect a Playwright Chromium the site resolves', () => {
    const exe = path.join(tmp, 'chrome');
    writeFileSync(exe, '');
    fakePackage(site, 'playwright', '1.62.1', `module.exports = { chromium: { executablePath: () => ${JSON.stringify(exe)} } };`);
    expect(resolveDiagramMode({}, site)).toBe('build');
  });

  it('is what the diagram detection and dockitty-pdf use', () => {
    expect(readFileSync(path.join(PKG_DIR, 'lib/integrations/diagrams.ts'), 'utf8')).toMatch(/addOnRequires\(\{ root \}\)/);
    const pdf = readFileSync(path.join(PKG_DIR, 'scripts/dockitty-pdf.mjs'), 'utf8');
    expect(pdf).toMatch(/requireAddOn\(name\)/);
    expect(pdf).not.toMatch(/await import\(name\)/);
  });
});

describe('the version check', () => {
  const pins = { 'starlight-openapi': '0.27.0', '@astrojs/markdown-satteri': '0.4.4' };

  it('reads the version the site has installed, from the nearest node_modules up', () => {
    fakePackage(tmp, '@astrojs/markdown-satteri', '0.4.10', '');
    expect(installedAddOnVersion('@astrojs/markdown-satteri', { root: site })).toBe('0.4.10');
    expect(installedAddOnVersion('starlight-openapi', { root: site })).toBeUndefined();
  });

  it('warns on a version other than the pin, and only then', () => {
    fakePackage(site, 'starlight-openapi', '0.28.0', '');
    fakePackage(site, '@astrojs/markdown-satteri', '0.4.4', '');
    const warnings: string[] = [];
    const mismatches = checkAddOnVersions(['starlight-openapi', '@astrojs/markdown-satteri'], {
      root: site,
      pins,
      warn: (m) => warnings.push(m),
    });
    expect(mismatches).toEqual([{ name: 'starlight-openapi', installed: '0.28.0', pinned: '0.27.0' }]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('starlight-openapi 0.28.0 is installed, but the toolkit pins 0.27.0');
    expect(warnings[0]).toContain('starlight-openapi@0.27.0');
  });

  it('says nothing for an add-on that is not installed, or one without a pin', () => {
    fakePackage(site, 'dk-fake-addon', '9.9.9', '');
    const warnings: string[] = [];
    expect(checkAddOnVersions(['starlight-openapi', 'dk-fake-addon'], { root: site, pins, warn: (m) => warnings.push(m) })).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('is wired where the features are configured', () => {
    expect(readFileSync(path.join(PKG_DIR, 'lib/config.ts'), 'utf8')).toMatch(
      /if \(openapiOpts\) checkAddOnVersions\(\['starlight-openapi', '@astrojs\/markdown-satteri'\]/,
    );
    expect(readFileSync(path.join(PKG_DIR, 'lib/integrations/diagrams.ts'), 'utf8')).toMatch(/checkAddOnVersions\(\['playwright'\]/);
    expect(readFileSync(path.join(PKG_DIR, 'scripts/dockitty-pdf.mjs'), 'utf8')).toMatch(/checkAddOnVersions\(\['playwright'\]/);
  });
});
