// Package visibility check for the release workflow (#466).
//
// The intended visibility of each published package is recorded in
// docs/operations/releasing.md ("Package visibility"). `PACKAGES` below mirrors that
// record; change both together. The release workflow runs this script with the
// run's GITHUB_TOKEN (`packages: read`) and reads the package's `visibility`
// from the GitHub REST API:
//
//   GET /orgs/{org}/packages/npm/{name}  →  { visibility: 'public' | 'private' | 'internal', … }
//
// Outcomes, per package:
//   ok      — the API answered and the visibility matches the record.
//   error   — the API answered and the visibility does NOT match. The job fails.
//   error   — also: no token (a configuration bug), or HTTP 404. The package
//             exists once published, so a 404 means it is invisible to this
//             token, which is the failure this check exists to catch.
//   warning — HTTP 404 on a rehearsal (DK_PUBLISHED=false) for a package in
//             FIRST_PUBLISH_PENDING: it does not exist before its first
//             publish. Reported as NOT verified, never as a pass.
//   warning — the token was refused (401 or 403). GitHub documents this endpoint
//             for classic tokens only, but the release run's GITHUB_TOKEN read
//             it on 2026-12-12 (Actions run 48987572371); this path is the
//             fallback if that ever changes. Also: the
//             request failed or returned another status. The job stays green,
//             prints a loud warning that points at the manual checklist item in
//             releasing.md, and adds a "NOT verified" line to the run summary.
//             Unreadable is never reported as a pass.
//
// Pure decision + a thin I/O shell, so `node --test .github/scripts/*.test.mjs` proves the
// decision offline.

import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const ORG = 'open-kitty';

// Recorded intent (docs/operations/releasing.md, "Package visibility"). Only packages
// with a recorded decision belong here. `doc-kitty-mcp`'s was recorded when
// #499 published it (#408).
export const PACKAGES = Object.freeze({
  'doc-toolkit': 'public',
  'doc-kitty-mcp': 'public',
});

// Packages not published yet. On a rehearsal (nothing published) a 404 for one
// of these is a warning: it does not exist before its first publish. Every
// other package stays fail-closed. Remove a name once its first release is out.
// doc-kitty-mcp left it on 2026-12-21, published by v0.9.0 (run 50843708826).
export const FIRST_PUBLISH_PENDING = Object.freeze(new Set());

const MANUAL = 'Check it by hand on the package settings page and record the date (docs/operations/releasing.md, "Package visibility").';

/**
 * @param {{name:string, expected:string, missingToken?:boolean, status?:number, body?:unknown, error?:string, published?:boolean, pending?:ReadonlySet<string>}} input
 *   `missingToken` is true when no token was supplied; `status`/`body` are the
 *   API response; `error` is a request failure message. `published` is false
 *   on a rehearsal, where this run published nothing (default true).
 * @returns {{level:'ok'|'error'|'warning', message:string}}
 */
export function decideVisibility({ name, expected, missingToken, status, body, error, published = true, pending = FIRST_PUBLISH_PENDING }) {
  const pkg = `@${ORG}/${name}`;
  if (missingToken) {
    return { level: 'error', message: `${pkg}: no GITHUB_TOKEN was supplied to the visibility check. This is a workflow configuration bug; pass the token in the job's env.` };
  }
  if (error) {
    return { level: 'warning', message: `${pkg}: could not query package metadata (${error}). Visibility NOT verified. ${MANUAL}` };
  }
  if (status === 404 && !published && pending.has(name)) {
    // A rehearsal publishes nothing, so a package before its first publish is
    // not there yet. That is not a pass either: say it was not verified.
    return {
      level: 'warning',
      message: `${pkg}: the API answered HTTP 404 and this run published nothing, so the package may not exist yet. Visibility NOT verified; the release run that publishes it checks it. ${MANUAL}`,
    };
  }
  if (status === 404) {
    return {
      level: 'error',
      message: `${pkg}: the API answered HTTP 404. The package exists after a publish, so it is invisible to this token. Check its visibility and access on the package settings page. ${MANUAL}`,
    };
  }
  if (status !== 200) {
    return {
      level: 'warning',
      message: `${pkg}: the token cannot read package metadata (HTTP ${status}). Visibility NOT verified. ${MANUAL}`,
    };
  }
  const actual = body && typeof body === 'object' ? body.visibility : undefined;
  if (typeof actual !== 'string') {
    return { level: 'warning', message: `${pkg}: the API response has no visibility field. Visibility NOT verified. ${MANUAL}` };
  }
  if (actual !== expected) {
    return {
      level: 'error',
      message: `${pkg} is ${actual} on GitHub Packages, but the recorded visibility is ${expected}. An org owner must set it on the package settings page, or the record in docs/operations/releasing.md must change.`,
    };
  }
  return { level: 'ok', message: `${pkg} is ${actual}, as recorded.` };
}

/**
 * Process exit code for a run: only an `error` fails the job.
 * @param {Iterable<'ok'|'error'|'warning'>} levels
 */
export function exitCode(levels) {
  return [...levels].includes('error') ? 1 : 0;
}

async function query(name, token) {
  const url = `https://api.github.com/orgs/${ORG}/packages/npm/${encodeURIComponent(name)}`;
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    let body;
    try {
      body = await res.json();
    } catch {
      body = undefined;
    }
    return { status: res.status, body };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const token = process.env.GITHUB_TOKEN;
  const levels = [];
  for (const [name, expected] of Object.entries(PACKAGES)) {
    const result = token ? await query(name, token) : { missingToken: true };
    const published = process.env.DK_PUBLISHED !== 'false';
    const { level, message } = decideVisibility({ name, expected, published, ...result });
    levels.push(level);
    if (level === 'ok') process.stdout.write(`${message}\n`);
    else process.stdout.write(`::${level}::${message}\n`);
    if (level === 'warning' && process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- Package visibility NOT verified: ${message}\n`);
    }
  }
  process.exit(exitCode(levels));
}
