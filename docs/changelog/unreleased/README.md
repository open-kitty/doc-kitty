# Changelog fragments

Each change that a user of the toolkit would notice adds **one new file here**.
This folder holds entries, not pages: the docs gates (frontmatter, links,
markdownlint, Vale) leave it out, and it is listed in no index.
Do not edit `## [Unreleased]` in `CHANGELOG.md`. Parallel PRs then never touch
the same lines, so merging one does not put the others into conflict
([ADR-0072](../../adr/0072-parallel-landing-without-shared-files.md)).

## Write a fragment

Name the file `<issue>-<slug>.md`, for example `250-github-alerts-as-asides.md`.
Use `<slug>.md` when there is no issue. Names are lower-case kebab-case.

```markdown
---
section: Added
---

- **GitHub alert blockquotes render as Starlight asides (#250).** Before, a
  `> [!NOTE]` blockquote rendered as a plain quote. Now it renders as the
  matching native aside. See
  [ADR-0068](docs/adr/0068-github-alerts-as-starlight-asides.md).
```

- `section` is one of `Breaking`, `Added`, `Changed`, `Deprecated`, `Removed`,
  `Fixed`, `Security` or `Documentation`. It is the only frontmatter key.
- The body is the entry exactly as it will appear in `CHANGELOG.md`: a `- `
  bullet that opens with a bold lead naming what a reader sees and the issue
  number. Write "Before, … Now, …". Link files relative to the repository
  root (`docs/adr/…`), never with `../`: the entry is read from `CHANGELOG.md`.
- No headings in the body, neither `#` ones nor underlined ones. One fragment
  can hold more than one bullet.
- Within each section the entries run by issue number, lowest first (two
  fragments with one number by name). Fragments without a number follow, by
  name. Merge order never matters.

`pnpm validate:changelog` checks every fragment and the announcement (CI runs it), and
`pnpm changelog:preview` prints `CHANGELOG.md` with the fragments in place. The
example site shows them as `[Unreleased]` on its release-history page.

## The release announcement

`ANNOUNCEMENT.md` in this folder is the short text the next release opens with.
It goes directly under the version heading in `CHANGELOG.md`, above the entries,
and the GitHub Release copies that section, so both open with the same message.

Write it for a developer who maintains a site built with the toolkit and has to
decide whether to upgrade:

1. A bold bottom line: what they get, and whether they must act.
2. What to do, with the command. Link the migration guide when there is one.
3. A few bullets on what they can now do. The entries below it carry the detail.

- The file is plain Markdown without frontmatter, and without headings, `## `
  lines in a code block, or `[x]: url` definitions: they would end the
  version's section early.
- Link files as the entries do, relative to the repository root (`docs/…`).
  GitHub points such links on the release page at that release's tag.
- State only what the entries support. An agent may draft it, for example with
  the `comms-cleo` profile. A maintainer approves it by merging the PR. CI
  checks the format and never writes the text.
- Write it when you prepare the release, not in each feature PR. An entry added
  after it can change what it should say, so read it again before you tag.

## At release time

`pnpm changelog:release <x.y.z>` writes the announcement and the fragments into a
`## [x.y.z] — <date>` section, moves the compare links and deletes the released
files. Without an announcement it refuses, unless you pass `--no-announcement`,
for example for a small patch. See [Releasing](../../operations/releasing.md).
