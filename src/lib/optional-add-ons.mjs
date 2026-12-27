/**
 * The toolkit's optional add-ons: `starlight-openapi` and `playwright`. (The
 * renderer's Markdown processor, `@astrojs/markdown-satteri`, is astro's own
 * copy, not an add-on: #531.) A site that uses OpenAPI pages, build-mode diagrams or PDFs
 * installs the add-on itself, at the version the toolkit pins under
 * `dockitty.optionalPeers` in its package.json.
 *
 * They are not declared as optional peers: GitHub Packages drops
 * `peerDependenciesMeta` from its registry metadata, so npm and pnpm would
 * install an optional peer for every site. Two things a peer gave for free are
 * done here instead:
 *
 *  - Resolution. An undeclared add-on is not linked next to the toolkit, so it
 *    is looked up from the SITE first (its root `package.json`), then from the
 *    toolkit's own location. The second covers a hoisted install and this repo.
 *  - The version warning. The package manager no longer compares the installed
 *    version with the pin, so {@link checkAddOnVersions} does, and warns.
 *
 * Plain JS (no TypeScript) so the bare-Node `dockitty-pdf` script can import it.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const TOOLKIT_MANIFEST = fileURLToPath(new URL('../package.json', import.meta.url));

/** @param {string | URL | undefined} root */
function rootPath(root) {
  if (root === undefined) return process.cwd();
  return root instanceof URL ? fileURLToPath(root) : root;
}

/**
 * The pinned add-on versions, `name -> exact version`, from the toolkit's
 * package.json (`dockitty.optionalPeers`).
 * @param {string} [manifestPath]
 * @returns {Record<string, string>}
 */
export function optionalAddOnPins(manifestPath = TOOLKIT_MANIFEST) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  return { ...(manifest.dockitty?.optionalPeers ?? {}) };
}

/**
 * The `require` functions an add-on is looked up with, in order: the site's
 * (from `root`, default the working directory), then the toolkit's own.
 * @param {{ root?: string | URL, toolkit?: string | URL }} [opts]
 * @returns {NodeJS.Require[]}
 */
export function addOnRequires({ root, toolkit = import.meta.url } = {}) {
  return [createRequire(path.join(rootPath(root), 'package.json')), createRequire(toolkit)];
}

/**
 * Load an add-on as the site resolves it, else as the toolkit does. Throws the
 * last error when neither finds it.
 * @param {string} name
 * @param {{ root?: string | URL, toolkit?: string | URL }} [opts]
 * @returns {unknown}
 */
export function requireAddOn(name, opts = {}) {
  let last;
  for (const req of addOnRequires(opts)) {
    try {
      return req(name);
    } catch (err) {
      last = err;
    }
  }
  throw last;
}

/**
 * The version of `name` the site has installed: the first
 * `node_modules/<name>/package.json` from `root` up, or `undefined`.
 * @param {string} name
 * @param {{ root?: string | URL }} [opts]
 * @returns {string | undefined}
 */
export function installedAddOnVersion(name, { root } = {}) {
  let dir = path.resolve(rootPath(root));
  for (;;) {
    const manifest = path.join(dir, 'node_modules', ...name.split('/'), 'package.json');
    if (existsSync(manifest)) {
      try {
        const version = JSON.parse(readFileSync(manifest, 'utf8')).version;
        return typeof version === 'string' ? version : undefined;
      } catch {
        return undefined;
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

/**
 * Warn, never fail, when an installed add-on is not the pinned version. An
 * add-on that is not installed is not reported: the feature that needs it says so.
 * @param {string[]} names
 * @param {{ root?: string | URL, warn?: (message: string) => void, pins?: Record<string, string> }} [opts]
 * @returns {{ name: string, installed: string, pinned: string }[]} the mismatches
 */
export function checkAddOnVersions(names, { root, warn = (m) => console.warn(m), pins = optionalAddOnPins() } = {}) {
  const mismatches = [];
  for (const name of names) {
    const pinned = pins[name];
    const installed = installedAddOnVersion(name, { root });
    if (!pinned || !installed || installed === pinned) continue;
    mismatches.push({ name, installed, pinned });
    warn(
      `[dk] ${name} ${installed} is installed, but the toolkit pins ${pinned} ` +
        `(dockitty.optionalPeers in @open-kitty/doc-toolkit's package.json). ` +
        `Install ${name}@${pinned}: another version is untested and may render differently.`,
    );
  }
  return mismatches;
}
