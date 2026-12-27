// Release assets for a version tag (release.yml, #544).
//
// Each GitHub Release carries the two npm tarballs the `verify` job packed and
// tested, plus a SHA256SUMS file beside them. A consumer then installs with no
// credential at all:
//
//   npm install https://github.com/open-kitty/doc-kitty/releases/download/v<version>/open-kitty-doc-toolkit-<version>.tgz
//
// GitHub Packages still needs a token even for public packages, so the
// release assets are the token-free route; the registry publish is unchanged.
// The assets are the same bytes the `publish` job sends to GitHub Packages
// (one verified artifact feeds both jobs), so the two routes never drift.
//
// Pure decisions plus a thin I/O shell, so `node --test .github/scripts/*.test.mjs`
// proves them offline. The workflow runs the shell twice:
//   - on a rehearsal (workflow_dispatch) in `verify`, with --dry-run: it checks
//     the packed set, writes SHA256SUMS next to it and prints the install
//     lines, and uploads nothing;
//   - on a pushed tag in the `github-release` job, which then attaches the
//     files it lists to the release.

import { createHash } from 'node:crypto';
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/** The packages released together, in publish order (one version, #408). */
export const PACKAGES = ['doc-toolkit', 'doc-kitty-mcp'];

/** The checksum file attached beside the tarballs. */
export const SUMS_FILE = 'SHA256SUMS';

/**
 * The tarball file names `npm pack` writes for `version`.
 * @param {string} version without `v`
 * @returns {string[]}
 */
export function tarballNames(version) {
  return PACKAGES.map((pkg) => `open-kitty-${pkg}-${version}.tgz`);
}

/**
 * The public download URL of one release asset.
 * @param {string} repository `owner/name`
 * @param {string} version without `v`
 * @param {string} file asset file name
 */
export function assetUrl(repository, version, file) {
  return `https://github.com/${repository}/releases/download/v${version}/${file}`;
}

/**
 * A SHA256SUMS body in `sha256sum` format (two spaces, then the name), sorted
 * by name so the file is stable whatever order the files were found in.
 * `sha256sum -c SHA256SUMS` verifies it.
 * @param {Array<{ name: string, sha256: string }>} entries
 */
export function sha256sums(entries) {
  return [...entries]
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map(({ name, sha256 }) => `${sha256}  ${name}\n`)
    .join('');
}

/**
 * Check the packed directory holds exactly the expected tarballs: a missing
 * one fails, and so does a stray one, so nothing unverified is attached.
 * @param {string} version
 * @param {string[]} present the `.tgz` names found
 * @returns {{ ok: true, tarballs: string[] } | { ok: false, error: string }}
 */
export function planAssets(version, present) {
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
    return { ok: false, error: `"${version}" is not a release version (x.y.z or x.y.z-pre)` };
  }
  const expected = tarballNames(version);
  const missing = expected.filter((name) => !present.includes(name));
  const stray = present.filter((name) => !expected.includes(name));
  if (missing.length > 0) return { ok: false, error: `missing release tarball(s): ${missing.join(', ')}` };
  if (stray.length > 0) return { ok: false, error: `unexpected tarball(s) in the release set: ${stray.join(', ')}` };
  return { ok: true, tarballs: expected };
}

function arg(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? undefined : process.argv[i + 1];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = arg('--version') ?? '';
  const dir = arg('--dir') ?? '.';
  const repository = arg('--repository') ?? process.env.GITHUB_REPOSITORY ?? 'open-kitty/doc-kitty';
  const dryRun = process.argv.includes('--dry-run');
  const present = readdirSync(dir).filter((name) => name.endsWith('.tgz'));
  const plan = planAssets(version, present);
  if (!plan.ok) {
    process.stdout.write(`::error::${plan.error}\n`);
    process.exit(1);
  }
  const entries = plan.tarballs.map((name) => ({
    name,
    sha256: createHash('sha256').update(readFileSync(path.join(dir, name))).digest('hex'),
  }));
  writeFileSync(path.join(dir, SUMS_FILE), sha256sums(entries));
  const files = [...plan.tarballs, SUMS_FILE].map((name) => path.join(dir, name));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `files=${files.join(' ')}\n`);
  const verb = dryRun ? 'Would attach' : 'Attaching';
  process.stdout.write(`${verb} ${files.length} asset(s) to v${version}:\n`);
  for (const { name, sha256 } of entries) process.stdout.write(`  ${name}  sha256 ${sha256}\n`);
  process.stdout.write(`  ${SUMS_FILE}\nToken-free install lines:\n`);
  for (const name of plan.tarballs) process.stdout.write(`  npm install ${assetUrl(repository, version, name)}\n`);
}
