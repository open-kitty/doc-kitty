// Offline proof of release-assets.mjs (#544): `node --test .github/scripts/*.test.mjs`.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { assetUrl, planAssets, sha256sums, tarballNames } from './release-assets.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'release-assets.mjs');

test('tarball names match what npm pack writes for both packages, toolkit first', () => {
  assert.deepEqual(tarballNames('0.9.2'), ['open-kitty-doc-toolkit-0.9.2.tgz', 'open-kitty-doc-kitty-mcp-0.9.2.tgz']);
});

test('the asset URL is the public release download URL for the tag', () => {
  assert.equal(
    assetUrl('open-kitty/doc-kitty', '0.9.2', 'open-kitty-doc-kitty-mcp-0.9.2.tgz'),
    'https://github.com/open-kitty/doc-kitty/releases/download/v0.9.2/open-kitty-doc-kitty-mcp-0.9.2.tgz',
  );
});

test('SHA256SUMS is sha256sum format, sorted by name', () => {
  assert.equal(
    sha256sums([
      { name: 'b.tgz', sha256: '22' },
      { name: 'a.tgz', sha256: '11' },
    ]),
    '11  a.tgz\n22  b.tgz\n',
  );
});

test('planAssets accepts exactly the two tarballs and refuses missing or stray ones', () => {
  const both = tarballNames('1.0.0');
  assert.deepEqual(planAssets('1.0.0', [...both].reverse()), { ok: true, tarballs: both });
  assert.match(planAssets('1.0.0', [both[0]]).error, /missing release tarball\(s\): open-kitty-doc-kitty-mcp-1\.0\.0\.tgz/);
  assert.match(planAssets('1.0.0', [...both, 'open-kitty-doc-toolkit-0.9.9.tgz']).error, /unexpected tarball/);
  assert.match(planAssets('v1.0.0', both).error, /not a release version/);
  assert.equal(planAssets('1.0.0-rc.1', tarballNames('1.0.0-rc.1')).ok, true);
});

test('the shell writes a SHA256SUMS that matches the bytes and lists the files to attach', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'release-assets-'));
  try {
    for (const [i, name] of tarballNames('1.2.3').entries()) writeFileSync(path.join(dir, name), `tarball ${i}`);
    const out = path.join(dir, 'gh-output');
    writeFileSync(out, '');
    const stdout = execFileSync(process.execPath, [SCRIPT, '--version', '1.2.3', '--dir', dir, '--dry-run'], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_OUTPUT: out, GITHUB_REPOSITORY: 'open-kitty/doc-kitty' },
    });
    const sums = readFileSync(path.join(dir, 'SHA256SUMS'), 'utf8');
    for (const name of tarballNames('1.2.3')) {
      const digest = createHash('sha256').update(readFileSync(path.join(dir, name))).digest('hex');
      assert.ok(sums.includes(`${digest}  ${name}\n`), `SHA256SUMS lists ${name}`);
    }
    assert.match(stdout, /Would attach 3 asset\(s\) to v1\.2\.3/);
    assert.match(stdout, /npm install https:\/\/github\.com\/open-kitty\/doc-kitty\/releases\/download\/v1\.2\.3\/open-kitty-doc-kitty-mcp-1\.2\.3\.tgz/);
    const files = readFileSync(out, 'utf8').match(/^files=(.*)$/m)[1].split(' ');
    assert.deepEqual(files.map((f) => path.basename(f)), [...tarballNames('1.2.3'), 'SHA256SUMS']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('release.yml attaches the verified tarballs and SHA256SUMS to the Release, and rehearses it', () => {
  const yml = readFileSync(new URL('../workflows/release.yml', import.meta.url), 'utf8');
  const job = yml.slice(yml.indexOf('\n  github-release:'));
  assert.match(job, /needs\.publish\.result == 'success'/, 'assets only after the registry publish');
  assert.match(job, /name: npm-tarball/, 'the same verified artifact the publish job used');
  assert.match(job, /release-assets\.mjs --version "\$VERSION" --dir release\n/, 'the real run, not a dry run');
  assert.match(job, /gh release create "\$TAG" "\$\{assets\[@\]\}"/, 'a new release carries the assets');
  assert.match(job, /\$\{#assets\[@\]\}" -ne 3/, 'an empty or short asset list fails before anything is created');
  assert.match(job, /draft" = "true"[\s\S]*gh release upload "\$TAG" "\$\{assets\[@\]\}"[\s\S]*gh release edit "\$TAG" --draft=false/, 'a draft left by a stopped run is finished');
  assert.match(job, /immutable, so its assets cannot be added[\s\S]*exit 1/, 'a published release without assets fails loudly');
  const verify = yml.slice(yml.indexOf('\n  verify:'), yml.indexOf('\n  publish:'));
  const plan = verify.slice(verify.indexOf('Release assets plan'), verify.indexOf('Upload the verified tarballs'));
  assert.match(plan, /release-assets\.mjs --version "\$VERSION" --dir "\$RUNNER_TEMP\/release" --dry-run/);
  assert.doesNotMatch(plan, /if: github\.event_name/, 'the plan runs before a tag publish too');
});
