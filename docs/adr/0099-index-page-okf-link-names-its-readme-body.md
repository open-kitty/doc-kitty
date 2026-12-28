---
title: "ADR-0099: An index page's OKF link names its README body when it has one"
description: On an index page with a README body, the footer's and head's OKF link names the body page the export writes; a body-less index keeps its section listing.
doc_status: active
updated: 2026-12-28T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0059-content-graph-and-okf-alignment
---

# ADR-0099: An index page's OKF link names its README body when it has one

## Status

Accepted (2026-12-28). It decides #565, raised in the Operation Open Door
grounding (finding F6). On 28 December 2026 the Operator ruled for this option,
first-hand in the Open Door coordinator's session.
Accepted by the Architect, given first-hand in the Custodian Lab lander's session
(`session_01E5wJU8tSDcj5XFeug4UgvZ`) on 28 December 2026, as the pull request
landed ("Accept all three").

## Context

Each page offers "This page as data" links in its footer, and as `<link
rel="alternate">` tags in its head. The OKF link mapped every page to its file
in the exported OKF bundle with `bundlePathOf`. On an index page (a section
`README`, or the site root) that file is the section's `index.md`. ADR-0059
keeps that file an OKF §8 entry list. When the README has a body, the export
writes the body as a sibling concept page, `<id>.md` (`overviewPathOf`, from
the addendum of 25 October 2026), and lists it first in the index.

So on the root page, the page link and the site-wide "OKF bundle" link both
named `/okf/index.md`. On any hub with a body, the page link named the listing,
not the page's own text. "This page as data" did not deliver this page.

## Decision

1. **An index page with a README body links that body.** Its OKF page link,
   in the footer and in the head, names `<id>.md`, the concept page the export
   writes for the body. On the root page that is `/okf/README.md`.
2. **A body-less index keeps its listing.** A README that is only frontmatter,
   HTML comments or MDX `import`/`export` lines has no body page, so its link
   stays the section's `index.md`. The test is the export's own `hasBody`, so
   the link names a file only when the export writes it.
3. **The basename `index` keeps its listing.** With that basename the body page
   would be `index.md` itself, so the export writes no separate page and the
   link stays the listing.
4. **Only the page link changes.** In-content links to a README still resolve
   to the index (ADR-0059, item 1 of the 24 October addendum). The listing
   still lists the body page first, so an agent at the section entry reaches
   both.

## Consequences

### Positive

- "This page as data" is this page on every index page.
- On the root page, the page link and the site-wide bundle link no longer name
  the same file.

### Negative

- An index page and its in-content links now resolve to different files: the
  body page, and the listing. Both are in the bundle, and the listing links
  the body.
- An agent that used the root page link as the bundle entry point now gets the
  root's prose. The bundle link (`/okf/index.md`) is the entry point.

### Risks

- If OKF later lets an index carry its own prose, the two files may merge
  again. This mapping would then follow `bundlePathOf` again.

## Alternatives considered

### Keep the section index for every index page

The listing carries the children as well as a link to the body, as the
rendered hub shows both. This option was proposed first; the Operator ruled
for the body.

### Hide the page link on the root page

It removes the duplicate, but makes the root the one page without an OKF link.

## References

- Issue #565.
- [ADR-0059](0059-content-graph-and-okf-alignment.md) and its addenda.
- `src/lib/page-formats.ts` (`okfPathOf`), and `src/lib/okf-export/core.mjs`
  (`bundlePathOf`, `overviewPathOf`, `hasBody`).
