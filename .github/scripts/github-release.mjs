// GitHub Release for a version tag (release.yml, after `publish`).
//
// The release workflow publishes the packages; this script prepares the
// matching GitHub Release so a release page exists for every tag (v0.8.4 and
// v0.9.0 had none because nothing created it). It decides three things and
// writes the notes file the `gh release create` step uses:
//
//   title  — "DocKitty <version>", as the earlier releases are named.
//   notes  — that version's section of CHANGELOG.md, verbatim, links relative
//            as in the earlier release pages. A missing or empty section fails.
//   latest — true only when the version is stable (no `-`) and no other stable
//            `v*` tag is newer. A prerelease is marked as one and never latest.
//
// Pure decisions plus a thin I/O shell, so `node --test .github/scripts/*.test.mjs`
// proves them offline. The workflow runs the shell twice:
//   - on a rehearsal (workflow_dispatch) in `verify`, with --dry-run: it prints
//     what it would create and creates nothing;
//   - on a pushed tag in the `github-release` job, which then calls
//     `gh release create` with the outputs.

import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/**
 * The body of one version's section in a Keep-a-Changelog file: the lines
 * after `## [<version>]` up to the next `## [` heading or the first link
 * reference definition (`[x]: url`, the compare links at the file's end), trimmed.
 *
 * @param {string} changelog
 * @param {string} version
 * @returns {string} empty when the section is missing or holds nothing
 */
export function extractNotes(changelog, version) {
  const lines = changelog.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
  if (start === -1) return '';
  let end = lines.findIndex((line, i) => i > start && (line.startsWith('## [') || /^\[[^\]]+\]:\s/.test(line)));
  if (end === -1) end = lines.length;
  return lines.slice(start + 1, end).join('\n').trim();
}

/** @param {string} v */
const isStable = (v) => !v.includes('-');

/**
 * Compare two `x.y.z` versions numerically (prerelease suffixes ignored; only
 * stable versions are compared).
 * @param {string} a
 * @param {string} b
 */
function compareStable(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/**
 * Whether the release of `version` should be marked latest.
 *
 * @param {string} version the version being released, without `v`
 * @param {string[]} tags every tag of the repository (any form)
 * @returns {boolean}
 */
export function isLatest(version, tags) {
  if (!isStable(version)) return false;
  const stable = tags
    .filter((t) => /^v\d+\.\d+\.\d+$/.test(t))
    .map((t) => t.slice(1));
  return stable.every((other) => compareStable(version, other) >= 0);
}

/**
 * Everything the release step needs, or an error.
 *
 * @param {{ version: string, changelog: string, tags: string[] }} input
 * @returns {{ ok: true, tag: string, title: string, notes: string, latest: boolean, prerelease: boolean } | { ok: false, error: string }}
 */
export function planRelease({ version, changelog, tags }) {
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
    return { ok: false, error: `"${version}" is not a release version (x.y.z or x.y.z-pre)` };
  }
  const notes = extractNotes(changelog, version);
  if (!notes) {
    return { ok: false, error: `CHANGELOG.md has no notes under "## [${version}]"` };
  }
  return {
    ok: true,
    tag: `v${version}`,
    title: `DocKitty ${version}`,
    notes,
    latest: isLatest(version, tags),
    prerelease: !isStable(version),
  };
}

function arg(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? undefined : process.argv[i + 1];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = arg('--version');
  const out = arg('--notes-file') ?? 'release-notes.md';
  const dryRun = process.argv.includes('--dry-run');
  const changelog = readFileSync(arg('--changelog') ?? 'CHANGELOG.md', 'utf8');
  const tags = execFileSync('git', ['tag', '--list', 'v*'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const plan = planRelease({ version: version ?? '', changelog, tags });
  if (!plan.ok) {
    process.stdout.write(`::error::${plan.error}\n`);
    process.exit(1);
  }
  writeFileSync(out, `${plan.notes}\n`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `tag=${plan.tag}\ntitle=${plan.title}\nlatest=${plan.latest}\nprerelease=${plan.prerelease}\n`,
    );
  }
  const verb = dryRun ? 'Would create' : 'Creating';
  process.stdout.write(
    `${verb} GitHub Release ${plan.tag} "${plan.title}" (latest: ${plan.latest}, prerelease: ${plan.prerelease}); ` +
      `notes: ${plan.notes.split('\n').length} line(s) from CHANGELOG.md, written to ${out}\n`,
  );
  if (dryRun) process.stdout.write(`${plan.notes.split('\n').slice(0, 5).join('\n')}\n…\n`);
}
