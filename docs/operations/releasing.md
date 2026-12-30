---
title: Releasing the toolkit to GitHub Packages
description: How a maintainer releases @open-kitty/doc-toolkit and @open-kitty/doc-kitty-mcp to GitHub Packages and as GitHub Release assets by pushing a version tag.
doc_status: active
updated: 2026-12-30T00:00:00Z
type: Operations
kind: How-To
authors:
  - human:stijn
tags: [release, github-packages, ops, github-actions]
related:
  - operations/ci-cd
  - guides/consumer-setup
---

# Releasing the toolkit to GitHub Packages

For a maintainer. Two packages are published to the **GitHub Packages npm
registry** (`npm.pkg.github.com`) by the release workflow,
`.github/workflows/release.yml`, when you push a `v<version>` tag:

| Package | Source | What it is |
| --- | --- | --- |
| `@open-kitty/doc-toolkit` | `src/` | The toolkit library. |
| `@open-kitty/doc-kitty-mcp` | `mcp/` | The generic MCP server; installs the `doc-kitty-mcp` bin. |

Both carry the same version, so one tag releases both (#408). The same run
also attaches both tarballs, with a `SHA256SUMS` file, to the tag's GitHub
Release, so consumers can install with no token
([Release assets](#release-assets-the-token-free-route), #544). This page
covers the one-time setup and the steps for each release.

## Why GitHub Packages, and what it costs

The package is distributed through GitHub Packages rather than the public npm
registry. The trade-off:

- **Publishing needs no external secret.** The workflow authenticates with the
  run's built-in `GITHUB_TOKEN`, scoped by `permissions: packages: write` on the
  `publish` job only. There is no `NPM_TOKEN` to create or rotate.
- **Installing needs a token.** GitHub Packages does not serve npm packages
  anonymously, even public ones. Every consumer — and every CI job — authenticates
  with a GitHub token that has `read:packages`. Because the package is public
  (see [Package visibility](#package-visibility)), any such token works, not only
  one with access to this repository. The
  [consumer setup guide](/guides/consumer-setup/) covers the `.npmrc` they need.

GitHub's own reference is
[Working with the npm registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry).

## Release assets: the token-free route

The install token is an adoption barrier, so every release also attaches the
packages to its GitHub Release (#544, the Operator's decision of 2026-12-27).
A release asset downloads anonymously, so this works with no account:

```sh
npm install https://github.com/open-kitty/doc-kitty/releases/download/v<version>/open-kitty-doc-toolkit-<version>.tgz
npm install https://github.com/open-kitty/doc-kitty/releases/download/v<version>/open-kitty-doc-kitty-mcp-<version>.tgz
```

The assets are `open-kitty-doc-toolkit-<version>.tgz`,
`open-kitty-doc-kitty-mcp-<version>.tgz` and `SHA256SUMS` (`sha256sum`
format). The route **keeps in step with GitHub Packages; it does not replace
it.** Both are fed from one place: the `verify` job packs and tests the two
tarballs once and uploads them as the `npm-tarball` artifact. `publish` sends
exactly those files to GitHub Packages, and `github-release`, which runs only
after `publish` succeeded, attaches the same files to the release. A version
goes on both routes with identical bytes, or the run is red. If
`github-release` fails after `publish`, the version is on GitHub Packages only
until a release with its assets is created ([step 8](#cutting-a-release)).
`.github/scripts/release-assets.mjs` checks that the artifact holds exactly the
two expected tarballs, writes `SHA256SUMS` and lists the files to attach.
**Releases are immutable here** (an owner-enforced repository setting): once a
release is published, no asset can be added, replaced or removed.
`gh release create <tag> <files>` uploads to a draft and publishes it only
after every upload succeeded, so the job never publishes a release without its
assets. Releases up to v0.9.1 were cut before this and never will carry assets.

## One-time setup

1. **Scope matches the owner.** GitHub Packages requires the package scope to
   match the repository owner, and the `repository` field in `src/package.json`
   to point at this repository — both link the package to `open-kitty/doc-kitty`
   and let it inherit the repo's visibility and permissions. `@open-kitty` matches
   since 0.8.2; up to 0.8.1 the package was `@spec-kitty/doc-toolkit`, under the
   repository's former owner. Change the scope and the `repository` field together
   if the repository moves again.
2. **No publish secret.** Nothing to add. `GITHUB_TOKEN` is injected into every
   run; the workflow widens it to `packages: write` for the `publish` job alone,
   and fork PRs never trigger the release workflow.
3. **Set the package visibility.** `--access public` is an npm-CLI flag that
   GitHub Packages does not use to set visibility, so a package can be created
   private on its first publish. An org owner sets it on the package settings
   page to match [Package visibility](#package-visibility).

`publishConfig` in `src/package.json` pins the registry
(`https://npm.pkg.github.com`) and `access: public`, so a stray `npm publish` from
a checkout cannot go to the public npm registry by mistake.

## Package visibility

The registry choice above (PR #108) is unchanged. Issue #466 added the record of
the packages' visibility on that registry.

| Package | Visibility | Decided | Reason |
| --- | --- | --- | --- |
| `@open-kitty/doc-toolkit` | **public** | 2026-12-12, by the Architect (#466), for `@spec-kitty/doc-toolkit`; carried to the new name when the Architect ratified the rename on 2026-12-16 | Any GitHub token with `read:packages` can install it, so consumers' CI, including pull requests from forks, can install it without access to this repository. |
| `@open-kitty/doc-kitty-mcp` | **public** | 2026-12-21, by the Architect, recorded by the Operator in the doc-kitty Lander session when #499 landed (#408) | The same rule as the toolkit: any GitHub token with `read:packages` can install it. |

Public on GitHub Packages still needs a token to install: GitHub Packages never
serves npm packages anonymously. Publishing to the public npm registry as well
was an option and was not chosen.

The visibility is a setting on the package, not something the release workflow
sets. Only an org owner can change it, on the package settings page reached from
the repository's [Packages page](https://github.com/open-kitty/doc-kitty/packages).

**Last verified by an org owner:** 2026-12-12, by the Architect (#466), for
`@spec-kitty/doc-toolkit`. Not yet verified by hand for the `@open-kitty`
packages. The same day, the release workflow's `visibility` job read the setting
back as public on its own
([rehearsal run](https://github.com/open-kitty/doc-kitty/actions/runs/48987572371),
dispatched on `main` at `0b0f063`).

**Last read by the release run:** 2026-12-21, by the `visibility` job of the
v0.9.0 release
([run 50843708826](https://github.com/open-kitty/doc-kitty/actions/runs/50843708826),
tag `v0.9.0` at `e5181b8`): `@open-kitty/doc-toolkit is public, as recorded.` and
`@open-kitty/doc-kitty-mcp is public, as recorded.`, the MCP package's first
publish.

**Install with a workflow's `GITHUB_TOKEN` from another repository:**
**verified** on 2026-12-25. The CI workflow of open-kitty/open-kitty-design, on
a `push` to its `main` at `65dd6a1`
([run 51845390129](https://github.com/open-kitty/open-kitty-design/actions/runs/51845390129)), installed `@open-kitty/doc-toolkit` 0.9.0 with only
`GITHUB_TOKEN`, `permissions: packages: read`, and `actions/setup-node` with
`registry-url: https://npm.pkg.github.com` and `scope: '@open-kitty'`. The
install guide no longer keeps a `read:packages` PAT secret as the fallback for
that case.

**Install with a workflow's `GITHUB_TOKEN` from a fork pull request:** expected,
**still not verified**. GitHub can treat a fork pull request's token differently
from a same-repository run. To verify it, open a pull request from a fork in a
repository whose CI installs the toolkit this way, record the run link and date
here, and drop the hedge from the README and the consumer setup guide.

### How it is checked

- **Every release run.** The release workflow's `visibility` job reads each
  package's visibility from the GitHub REST API with the run's `GITHUB_TOKEN`
  (`packages: read`), using `.github/scripts/check-package-visibility.mjs`. It
  runs after a publish and on a rehearsal. A read that shows a different
  visibility from this table fails the job, and so does a missing token or an
  HTTP 404 (the package exists after a publish, so a 404 means it is invisible to
  the token). One exception: on a rehearsal, which publishes nothing, a 404 for a
  package not published yet (`FIRST_PUBLISH_PENDING` in the script, empty since
  v0.9.0 published the MCP server) is a
  warning, "not verified". Remove the package from that list once its first
  release is out. The run's `GITHUB_TOKEN` can read this endpoint: the 2026-12-12
  [rehearsal](https://github.com/open-kitty/doc-kitty/actions/runs/48987572371)
  logged `@spec-kitty/doc-toolkit is public, as recorded.`, although GitHub
  documents the endpoint for classic tokens only. If the token is ever refused
  (401 or 403), the job stays green, prints a warning and adds a "NOT verified"
  line to the run summary, and the manual check below is required. If that
  starts to happen on every run, switch to an org read-only token secret. The script's
  `PACKAGES` list mirrors the table above: change both together.
- **Manual check.** Needed only when the `visibility` job warns instead of
  reading the value, or after changing the table: an org owner opens the package settings
  page, confirms the visibility matches, and updates the *Last verified* date
  above through a PR.

## Cutting a release

1. **Bump the version.** Set `version` in `src/package.json` and the same
   value in `mcp/package.json`; the workflow fails if they differ. Under `0.x`, use
   the minor number for breaking changes and the patch number for everything else.
   The version also appears in places that CI checks against it. Update the
   `pnpm add @open-kitty/doc-toolkit@<version>` lines and the
   `@open-kitty/doc-kitty-mcp@<version>` install line in
   `docs/guides/consumer-setup.md` (the only install guide), the release asset
   URLs (`…/releases/download/v<version>/open-kitty-<package>-<version>.tgz`,
   two versions each) in that guide, `README.md` and
   `docs/guides/mcp-server-quickstart.md`, and the
   version in the shipped skills, `src/skills/*/SKILL.md`, in two places: each
   tag-pinned link (`https://github.com/open-kitty/doc-kitty/blob/v<version>/…`)
   names the new tag, and each provenance line reads "Doc Kitty skill, shipped
   in `@open-kitty/doc-toolkit` v<version>". The native-skills drift gate fails
   on any other version
   ([ADR-0092](../adr/0092-ship-native-skills-in-the-toolkit.md)). The
   generated example pages (glossary, Gherkin features) need no regeneration: a
   stamp's `by` names the version that last changed a page's content, so a
   version bump alone does not rewrite them (#398).
2. **Resync the consumption fixture.** A version bump changes the packed
   tarball, so regenerate the fixture lockfile:
   `DK_CONSUMPTION_BOOTSTRAP=1 node tests/consumption/scripts/run-consumption-test.mjs`.
   Commit the resulting `tests/consumption/consumer-fixture/pnpm-lock.yaml` change,
   which should touch only the toolkit's `integrity` and `version` lines. Also
   set the `version:` line of the `@open-kitty/doc-kitty-mcp@file:doc-kitty-mcp.tgz`
   entry in `tests/consumption/fixtures/mcp-consumer/pnpm-lock.yaml` to the new
   version (its integrity is re-pinned by the test at run time).
3. **Write the release into the CHANGELOG.** First write or re-read the
   announcement, `docs/changelog/unreleased/ANNOUNCEMENT.md`: the short text that
   opens both this version's CHANGELOG section and the GitHub Release. Its format
   is in the README linked below. Without it the next command refuses; pass
   `--no-announcement` for a release that needs none. Then run
   `pnpm changelog:release <version>`. It writes every fragment under
   `docs/changelog/unreleased/` into a `## [<version>] — <date>` section, below the
   announcement, moves the compare links and deletes the released files
   (`--date YYYY-MM-DD` overrides today's date). Review the diff and commit it. The workflow fails if the
   heading is missing. Between releases, each PR adds a fragment and never edits
   `[Unreleased]` (see [`docs/changelog/unreleased/README.md`](https://github.com/open-kitty/doc-kitty/blob/main/docs/changelog/unreleased/README.md)
   and [ADR-0072](../adr/0072-parallel-landing-without-shared-files.md)).
4. **Qualify changed doctrine.** When the release changes
   `doctrine/kitty-variation/`, validate its files with Charter's tools against
   a named contract release and record the result in the PR. Doc Kitty's own
   tests do not judge validity. See
   [Qualifying against the Charter contract](https://github.com/open-kitty/doc-kitty/blob/main/doctrine/README.md#qualifying-against-the-charter-contract).
5. **Merge through a PR** with `ci-ok` and the consumption test green.
6. **Rehearse (optional).** Run the *Release* workflow manually from the Actions
   tab. A manual run executes every gate plus `npm publish --dry-run` and the
   "Release assets plan" step, which prints the assets and the token-free
   install lines; it never publishes or attaches anything.
7. **Tag and push** the merged commit on `main`:

   ```sh
   git tag -a v<version> -m "v<version>"
   git push origin v<version>
   ```

   The workflow checks that the tag equals `src/package.json` `version`, re-runs
   typecheck, lint, unit tests, and the clean-room consumption test with its
   self-test (which includes the MCP server's packed-tarball test), then
   publishes the two verified tarballs to GitHub Packages with `GITHUB_TOKEN`,
   the toolkit first. A prerelease version (one with a `-`, e.g. `0.2.0-rc.1`)
   publishes under the `next` dist-tag so `latest` never moves to it.
8. **Verify** both packages on the repository's
   [Packages page](https://github.com/open-kitty/doc-kitty/packages) (or with an
   authenticated `npm view @open-kitty/doc-toolkit@<version>` and
   `npm view @open-kitty/doc-kitty-mcp@<version>` against the GitHub
   Packages registry), and the GitHub release the run's `github-release` job
   created for the tag: titled "DocKitty <version>", with the CHANGELOG
   section, announcement first, as its notes, marked latest only when it is the newest stable
   version. The job runs only after a successful publish; a rehearsal prints
   what it would create (the "GitHub Release plan" step, which also runs
   before a tag's publish) and creates nothing. Check that the release lists
   the two `.tgz` files and `SHA256SUMS`, and that a token-free
   `npm install <asset URL>` works.

   **If the job failed, re-run it first.** On the run's page, choose **Re-run
   failed jobs**, which re-runs `github-release` against the publish that
   already succeeded. Do not choose **Re-run all jobs**: it re-runs `publish`,
   GitHub Packages answers 409 for a version that is already out, and
   `github-release`, which runs only after a successful publish, is skipped.
   A re-run that finds the release stops green when it is published with its
   assets, attaches them and publishes it when it is still a draft, and fails
   when it is published without them. The "already has its assets" check
   compares file names, not checksums.

   **If the re-run fails too, create the release by hand, with its assets in
   the same command.** Releases are immutable, so a release published without
   its assets can never get them. Never run `gh release create` without the
   three files.

   1. Download the run's `npm-tarball` artifact into a folder. It is kept 7
      days; after that, `npm pack @open-kitty/doc-toolkit@<version>` and
      `npm pack @open-kitty/doc-kitty-mcp@<version>` fetch the same bytes from
      GitHub Packages with a `read:packages` token.
   2. Run `node .github/scripts/release-assets.mjs --version <version> --dir <folder>`
      to check the set and write `SHA256SUMS` beside the tarballs.
   3. Run `node .github/scripts/github-release.mjs --version <version>`. It
      writes the notes to `release-notes.md` and prints `latest: …` and
      `prerelease: …`.
   4. Create the release with the three files, the title, the notes and the
      printed `latest` value in one command, as the workflow does:

      ```sh
      gh release create v<version> \
        <folder>/open-kitty-doc-toolkit-<version>.tgz \
        <folder>/open-kitty-doc-kitty-mcp-<version>.tgz \
        <folder>/SHA256SUMS \
        --verify-tag --title "DocKitty <version>" \
        --notes-file release-notes.md --latest=<the printed value>
      ```

      Add `--prerelease` for a version with a `-`. Do not leave `--latest`
      out: GitHub would otherwise mark an older backfilled version latest.

   A release already published without assets cannot be repaired: the version
   stays on GitHub Packages only, and the next patch release carries assets
   again.
9. **Check the visibility.** Read the `visibility` job of the release run. If it
   read the value, it passed. If it warned that the visibility was not verified,
   do the [manual check](#how-it-is-checked) and record the date. This applies to
   every release, 0.8.0 included.

## When a release fails

- **Tag/version mismatch.** Delete the tag (`git push origin :v<version>`), fix
  the version on `main` through a PR, and tag again.
- **A gate fails.** Nothing was published. Fix forward through a PR and tag the
  fixed commit. Delete and recreate the tag only when no publish happened.
- **Only the toolkit published.** The toolkit publishes first; if the MCP
  server's publish then fails, that toolkit version is out and cannot be
  republished, so a re-run of the tag fails on it. Publish the verified MCP
  tarball from the run's `npm-tarball` artifact by hand
  (`npm publish ./open-kitty-doc-kitty-mcp-<version>.tgz --tag <dist-tag>`, with
  `latest`, or `next` for a version with a `-`, and a token that has
  `write:packages`), or release the next patch for both.
- **Published by mistake.** A published version number cannot be reused. Delete
  the bad version from the repository's Packages page and release the next patch
  instead.
