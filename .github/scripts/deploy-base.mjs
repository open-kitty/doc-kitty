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
 * @param {{ lastDeployed: string | null, head: string, isAncestor: (a: string, b: string) => boolean }} input
 * @returns {{ base: string, force: boolean, reason: string }}
 */
export function chooseDeployBase({ lastDeployed, head, isAncestor }) {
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

async function getJson(url, token) {
  const res = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

/** The repository's github-pages deployments, newest first, each with its statuses. */
async function fetchDeployments({ api, repo, token }) {
  const list = await getJson(`${api}/repos/${repo}/deployments?environment=github-pages&per_page=30`, token);
  const out = [];
  for (const d of list) {
    const statuses = await getJson(`${api}/repos/${repo}/deployments/${d.id}/statuses?per_page=100`, token);
    out.push({ sha: d.sha, statuses });
    if (statuses.some((s) => s.state === 'success')) break; // the newest success is all we need
  }
  return out;
}

// CLI: used by deploy.yml's detect-changes job. Writes `base` and `force` to
// $GITHUB_OUTPUT and the reason to the log.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { GITHUB_API_URL = 'https://api.github.com', GITHUB_REPOSITORY, GITHUB_TOKEN, GITHUB_SHA, GITHUB_OUTPUT } = process.env;
  let lastDeployed = null;
  try {
    lastDeployed = lastSuccessfulSha(await fetchDeployments({ api: GITHUB_API_URL, repo: GITHUB_REPOSITORY, token: GITHUB_TOKEN }));
  } catch (err) {
    console.log(`::warning::could not read the Pages deployments (${err.message}); deploying`);
  }
  const choice = chooseDeployBase({ lastDeployed, head: GITHUB_SHA, isAncestor: (a, b) => gitIsAncestor(a, b) });
  console.log(choice.reason);
  const lines = `base=${choice.base}\nforce=${choice.force}\n`;
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, lines);
  else process.stdout.write(lines);
}
