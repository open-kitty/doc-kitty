// node --test .github/scripts/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractNotes, isLatest, planRelease } from './github-release.mjs';

const CHANGELOG = [
  '# Changelog',
  '',
  '## [Unreleased]',
  '',
  'Fragments live elsewhere.',
  '',
  '## [0.9.0] — 2026-12-21',
  '',
  '### Added',
  '',
  '- **A thing (#1).** See [ADR](docs/adr/0001.md).',
  '',
  '## [0.8.4] — 2026-12-19',
  '',
  '### Fixed',
  '',
  '- **Another (#2).**',
  '',
  '[Unreleased]: https://example.test/compare/v0.9.0...HEAD',
].join('\n');

test('extractNotes takes one section, verbatim, links untouched', () => {
  assert.equal(extractNotes(CHANGELOG, '0.9.0'), '### Added\n\n- **A thing (#1).** See [ADR](docs/adr/0001.md).');
  assert.equal(extractNotes(CHANGELOG, '0.8.4'), '### Fixed\n\n- **Another (#2).**', 'the compare links at the end are not notes');
});

test('extractNotes is empty for a missing section, and reads CRLF', () => {
  assert.equal(extractNotes(CHANGELOG, '1.0.0'), '');
  assert.equal(extractNotes(CHANGELOG.replace(/\n/g, '\r\n'), '0.9.0').startsWith('### Added'), true);
});

test('latest only for the newest stable version', () => {
  const tags = ['v0.8.3', 'v0.8.4', 'v0.9.0', 'v0.1.0'];
  assert.equal(isLatest('0.9.0', tags), true);
  assert.equal(isLatest('0.8.4', tags), false, 'an older patch released after a newer minor is not latest');
  assert.equal(isLatest('0.10.0', [...tags, 'v0.10.0']), true, 'numeric, not lexical, order');
  assert.equal(isLatest('1.0.0-rc.1', [...tags, 'v1.0.0-rc.1']), false, 'a prerelease is never latest');
  assert.equal(isLatest('0.9.1', [...tags, 'v1.0.0-rc.1', 'v0.9.1']), true, 'prerelease tags do not count');
});

test('planRelease: title, tag, prerelease flag, and failures', () => {
  const plan = planRelease({ version: '0.9.0', changelog: CHANGELOG, tags: ['v0.8.4', 'v0.9.0'] });
  assert.deepEqual(
    { ok: plan.ok, tag: plan.tag, title: plan.title, latest: plan.latest, prerelease: plan.prerelease },
    { ok: true, tag: 'v0.9.0', title: 'DocKitty 0.9.0', latest: true, prerelease: false },
  );
  assert.equal(planRelease({ version: '1.0.0', changelog: CHANGELOG, tags: [] }).ok, false);
  assert.equal(planRelease({ version: 'main', changelog: CHANGELOG, tags: [] }).ok, false);
  const pre = planRelease({ version: '1.0.0-rc.1', changelog: `${CHANGELOG}\n## [1.0.0-rc.1]\n\n- x\n`, tags: [] });
  assert.equal(pre.ok && pre.prerelease, true);
});

test('release.yml creates the Release only after a publish, with contents: write, and rehearses it', () => {
  const yml = readFileSync(new URL('../workflows/release.yml', import.meta.url), 'utf8');
  const job = yml.slice(yml.indexOf('\n  github-release:'));
  assert.match(job, /needs: \[verify, publish\]/);
  assert.match(job, /needs\.publish\.result == 'success'/);
  assert.match(job, /contents: write/);
  assert.match(job, /gh release create/);
  assert.match(job, /gh release view "\$TAG"[^\n]*\n[^\n]*exit 0|already exists/, 'a re-run after a manual release stops green');
  assert.match(yml, /github-release\.mjs --version "\$VERSION" --dry-run/);
  const plan = yml.slice(yml.indexOf('GitHub Release plan'), yml.indexOf('Upload the verified tarballs'));
  assert.doesNotMatch(plan, /if: github\.event_name/, 'the plan runs before a tag publish too');
});

test('the real CHANGELOG has notes for every tagged 0.8+ release it records', () => {
  const changelog = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
  for (const v of ['0.8.4', '0.9.0']) assert.notEqual(extractNotes(changelog, v), '', v);
});
