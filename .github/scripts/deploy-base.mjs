// The deploy path gate's base (#276): diff from the last SUCCESSFUL Pages
// deployment, not from the push's own `event.before`.
//
// Why: deploy.yml's `pages` concurrency group keeps one pending run, so a later
// push replaces a code deploy that was still waiting. If that later push touches
// only repo_meta, its own range shows no deployable change and the code would
// stay undeployed until the next deployable push. Diffing from what is live
// covers every commit that has not been published yet.
//
// Fail safe: when the live SHA is unknown (no deployment, an API error) or is
// not in HEAD's history (main was rewritten), the gate forces a deploy. A
// spare build costs minutes; a skipped one leaves the site stale.
//
// No third-party deps: runnable under bare `node --test`.

import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/**
 * The SHA of the newest deployment that ever reached `success`. A success that a
 * later deployment superseded reads `inactive` on top, so the whole status
 * history counts, not only the latest status.
 * @param {Array<{ sha: string, statuses?: Array<{ state: string }> }> | undefined} deployments newest first
 * @returns {string | null}
 */
export function lastSuccessfulSha(deployments) {
  for (const d of deployments ?? []) {
    if ((d.statuses ?? []).some((s) => s.state === 'success')) return d.sha;
  }
  return null;
}

/**
 * @param {{ lastDeployed: string | null, head: string, isAncestor: (a: string, b: string) => boolean, runAttempt?: number }} input
 * @returns {{ base: string, force: boolean, reason: string }}
 */
export function chooseDeployBase({ lastDeployed, head, isAncestor, runAttempt = 1 }) {
  // "Re-run" of a run whose SHA is already live: the diff would be empty, but a
  // re-run is a deliberate request to republish (a broken artifact, say).
  if (lastDeployed && lastDeployed === head && runAttempt > 1) {
    return { base: '', force: true, reason: `re-run ${runAttempt} of the deployed ${head}; republishing` };
  }
  if (!lastDeployed) {
    return { base: '', force: true, reason: 'no successful Pages deployment found; deploying' };
  }
  if (!isAncestor(lastDeployed, head)) {
    return { base: '', force: true, reason: `the deployed ${lastDeployed} is not in the history of ${head}; deploying` };
  }
  return { base: lastDeployed, force: false, reason: `diffing ${lastDeployed}..${head} (the last successful deployment)` };
}

/** `git merge-base --is-ancestor a b` in `cwd`. */
export function gitIsAncestor(a, b, cwd = process.cwd()) {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', a, b], { cwd, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function getJson(url, token, fetchImpl) {
  const res = await fetchImpl(url, {
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

/** The repository's github-pages deployments, newest first, each with its statuses. */
async function fetchDeployments({ api, repo, token, fetchImpl }) {
  const list = await getJson(`${api}/repos/${repo}/deployments?environment=github-pages&per_page=30`, token, fetchImpl);
  const out = [];
  for (const d of list) {
    const statuses = await getJson(`${api}/repos/${repo}/deployments/${d.id}/statuses?per_page=100`, token, fetchImpl);
    out.push({ sha: d.sha, statuses });
    if (statuses.some((s) => s.state === 'success')) break; // the newest success is all we need
  }
  return out;
}

/**
 * The CLI body, with its I/O injected so a test can drive it. Returns the
 * `$GITHUB_OUTPUT` lines: `base`, `force` and `last_deployed`.
 * @param {{ env: Record<string, string | undefined>, fetchImpl?: typeof fetch, isAncestor?: (a: string, b: string) => boolean, log?: (m: string) => void }} io
 */
export async function run({ env, fetchImpl = fetch, isAncestor = (a, b) => gitIsAncestor(a, b), log = console.log }) {
  const { GITHUB_API_URL = 'https://api.github.com', GITHUB_REPOSITORY, GITHUB_TOKEN, GITHUB_SHA, GITHUB_RUN_ATTEMPT } = env;
  let lastDeployed = null;
  try {
    lastDeployed = lastSuccessfulSha(
      await fetchDeployments({ api: GITHUB_API_URL, repo: GITHUB_REPOSITORY, token: GITHUB_TOKEN, fetchImpl }),
    );
  } catch (err) {
    log(`::warning::could not read the Pages deployments (${err.message}); deploying`);
  }
  const choice = chooseDeployBase({ lastDeployed, head: GITHUB_SHA, isAncestor, runAttempt: Number(GITHUB_RUN_ATTEMPT ?? 1) });
  log(choice.reason);
  return `base=${choice.base}\nforce=${choice.force}\nlast_deployed=${lastDeployed ?? ''}\n`;
}

// CLI: used by deploy.yml's detect-changes job.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const lines = await run({ env: process.env });
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, lines);
  else process.stdout.write(lines);
}
