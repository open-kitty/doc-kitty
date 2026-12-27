// The deploy path gate's base (#276). deploy.yml keeps one pending run in the
// `pages` group, so a later push replaces a code deploy that was still waiting.
// When the later push touches only repo_meta, diffing it against its own
// `event.before` finds no deployable change and the code stays undeployed. The
// gate diffs against the last successfully deployed SHA instead.
// Runnable offline: `node --test .github/scripts/`.

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { lastSuccessfulSha, chooseDeployBase, gitIsAncestor, run } from './deploy-base.mjs';
import { deriveChangeGroups } from './derive-change-groups.mjs';

const dep = (sha, ...states) => ({ sha, statuses: states.map((state) => ({ state })) });

test('lastSuccessfulSha: the newest deployment that reached success, superseded ones included', () => {
  // Newest first, as the REST API lists them. A superseded success later reads
  // `inactive` on top, so any `success` in a deployment's history counts.
  const deployments = [
    dep('c3', 'queued', 'failure'),
    dep('b2', 'queued', 'in_progress', 'success', 'inactive'),
    dep('a1', 'success', 'inactive'),
  ];
  assert.equal(lastSuccessfulSha(deployments), 'b2');
});

test('lastSuccessfulSha: none succeeded, or nothing listed → null', () => {
  assert.equal(lastSuccessfulSha([dep('c3', 'failure'), dep('b2', 'error')]), null);
  assert.equal(lastSuccessfulSha([]), null);
  assert.equal(lastSuccessfulSha(undefined), null);
});

test('chooseDeployBase: no known deployment → force a deploy, never skip', () => {
  const r = chooseDeployBase({ lastDeployed: null, head: 'h', isAncestor: () => true });
  assert.equal(r.force, true);
  assert.equal(r.base, '');
});

test('chooseDeployBase: the deployed SHA is not in HEAD history (rewritten main) → force', () => {
  const r = chooseDeployBase({ lastDeployed: 'old', head: 'h', isAncestor: () => false });
  assert.equal(r.force, true);
});

test('chooseDeployBase: an ancestor → diff from it', () => {
  const r = chooseDeployBase({ lastDeployed: 'a1', head: 'h', isAncestor: () => true });
  assert.deepEqual([r.base, r.force], ['a1', false]);
});

// The sequence from the issue, on a real git history:
//   A deployed → B changes code, its deploy is cancelled while waiting →
//   C changes only repo_meta (agents/), so its run replaces B's.
function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}
function commit(cwd, rel, body, msg) {
  mkdirSync(path.dirname(path.join(cwd, rel)), { recursive: true });
  writeFileSync(path.join(cwd, rel), body);
  git(cwd, 'add', '-A');
  git(cwd, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', msg);
  return git(cwd, 'rev-parse', 'HEAD');
}
const changedGroups = (cwd, base, head) =>
  deriveChangeGroups(git(cwd, 'diff', '--name-only', `${base}..${head}`).split('\n').filter(Boolean));

test('cancelled code deploy, then a repo_meta-only push → the code still deploys', (t) => {
  const repo = mkdtempSync(path.join(tmpdir(), 'deploy-base-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  git(repo, 'init', '-q', '-b', 'main');
  const a = commit(repo, 'src/lib/a.ts', 'export const a = 1;\n', 'A: deployed');
  const b = commit(repo, 'src/lib/a.ts', 'export const a = 2;\n', 'B: code, deploy cancelled');
  const c = commit(repo, 'agents/README.md', '# agents\n', 'C: repo_meta only');

  // The old gate: C's own range (event.before = B) shows no deployable change.
  assert.equal(changedGroups(repo, b, c).code, false, 'precondition: B..C is meta-only');

  // The fixed gate: the last successful deployment is A (B never deployed).
  const lastDeployed = lastSuccessfulSha([dep(b, 'queued', 'cancelled'), dep(a, 'success', 'inactive')]);
  const choice = chooseDeployBase({ lastDeployed, head: c, isAncestor: (x, y) => gitIsAncestor(x, y, repo) });
  assert.deepEqual([choice.base, choice.force], [a, false]);
  assert.equal(changedGroups(repo, choice.base, c).code, true, 'A..C carries B\'s code change');
});

test('negative: a repo_meta-only push on top of a deployed SHA still skips', (t) => {
  const repo = mkdtempSync(path.join(tmpdir(), 'deploy-base-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  git(repo, 'init', '-q', '-b', 'main');
  const a = commit(repo, 'src/lib/a.ts', 'export const a = 1;\n', 'A: deployed');
  const c = commit(repo, 'agents/README.md', '# agents\n', 'C: repo_meta only');

  const choice = chooseDeployBase({ lastDeployed: a, head: c, isAncestor: (x, y) => gitIsAncestor(x, y, repo) });
  const g = changedGroups(repo, choice.base, c);
  assert.equal(choice.force, false);
  assert.deepEqual([g.code, g.example_content, g.repo_docs, g.workflows], [false, false, false, false]);
});

test('chooseDeployBase: a re-run of the SHA that is already live republishes', () => {
  const live = chooseDeployBase({ lastDeployed: 'h', head: 'h', isAncestor: () => true, runAttempt: 2 });
  assert.equal(live.force, true);
  // The first attempt on a live SHA has nothing to publish.
  const first = chooseDeployBase({ lastDeployed: 'h', head: 'h', isAncestor: () => true, runAttempt: 1 });
  assert.deepEqual([first.base, first.force], ['h', false]);
});

// The CLI glue, with the REST API stubbed.
function stubFetch(routes) {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const hit = Object.entries(routes).find(([k]) => url.includes(k));
    if (!hit) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => hit[1] };
  };
  return { impl, calls };
}
const ENV = { GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 't', GITHUB_SHA: 'head', GITHUB_RUN_ATTEMPT: '1' };

test('run: reads deployments newest first and stops at the first success', async () => {
  const { impl, calls } = stubFetch({
    'deployments?environment=github-pages': [{ id: 3, sha: 'c3' }, { id: 2, sha: 'b2' }, { id: 1, sha: 'a1' }],
    'deployments/3/statuses': [{ state: 'failure' }],
    'deployments/2/statuses': [{ state: 'inactive' }, { state: 'success' }],
  });
  const out = await run({ env: ENV, fetchImpl: impl, isAncestor: () => true, log: () => {} });
  assert.equal(out, 'base=b2\nforce=false\nlast_deployed=b2\n');
  assert.equal(calls.some((u) => u.includes('deployments/1/statuses')), false, 'no read past the first success');
});

test('run: an API error forces a deploy and warns', async () => {
  const logs = [];
  const { impl } = stubFetch({});
  const out = await run({ env: ENV, fetchImpl: impl, isAncestor: () => true, log: (m) => logs.push(m) });
  assert.equal(out, 'base=\nforce=true\nlast_deployed=\n');
  assert.match(logs[0], /^::warning::could not read the Pages deployments/);
});
