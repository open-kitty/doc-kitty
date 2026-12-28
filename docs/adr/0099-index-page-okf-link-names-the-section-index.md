---
title: "ADR-0099: An index page's OKF link names its section index, not its README body"
description: On an index page, the footer's and head's OKF link stays the section index, which lists the README body first and then the children, as the rendered hub shows both.
doc_status: active
updated: 2026-12-28T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0059-content-graph-and-okf-alignment
---

# ADR-0099: An index page's OKF link names its section index, not its README body

## Status

Proposed (2026-12-28). It decides #565, raised in the Operation Open Door
grounding. It awaits the Architect's acceptance at merge.

## Context

Each page offers "This page as data" links in its footer and as `<link
rel="alternate">` tags in its head. The OKF link maps the page to its file in
the exported OKF bundle with `bundlePathOf`. On an index page (a section
`README`, or the site root) that file is the section's `index.md`. ADR-0059
keeps that file an OKF §8 entry list. When the README has a body, the body is
exported as a sibling concept page, `<id>.md` (`overviewPathOf`, the addendum
of 25 October 2026), and the index lists it first.

So on the root page the page link and the site-wide "OKF bundle" link both name
`/okf/index.md`, and on any hub with a body the page link names the listing,
not the prose. The grounding asked whether the page link should name the body
instead.

## Decision

The OKF link of an index page keeps naming the section index, for three
reasons:

1. **The rendered hub is both.** A hub page shows its README body and then a
   card for each child. The OKF index carries both: the body, as its first
   entry, and the children. The body page alone would drop the children, which
   are most of what a hub is for.
2. **One mapping, one rule.** `bundlePathOf` is how every OKF link in the
   toolkit resolves a page, including links in content (ADR-0059, item 1 of
   the 24 October addendum). A second mapping for the footer alone would make
   the same page resolve to two files.
3. **The body is one step away, and stable.** The index's first entry links
   the overview page. An agent that wants the prose follows it; an agent that
   wants the section gets it at once.

On the root page the page link and the bundle link therefore coincide, by
design: the root index is the bundle's entry list. The footer keeps both,
because they belong to different groups (this page, the whole site).

## Consequences

### Positive

- No change for consumers, and nothing to migrate.
- The page link, the head link and in-content OKF links agree on every page.

### Negative

- On the root page two footer links point to the same file.
- A reader expecting the README's prose from an index page's OKF link gets
  the listing, one link away from it.

### Risks

- If OKF later lets an index carry its own prose, this decision should be
  revisited. The page link would then name the one file holding both.

## Alternatives considered

### Point an index page's link at its overview page

This drops the children, and adds a second page-to-file mapping. It also has
no target when the README has no body, or when the basename is `index`.

### Hide the page link on the root page

It removes the duplicate, but makes the root page the one page without an OKF
link, which is an exception to explain everywhere the links are documented.

## References

- Issue #565.
- [ADR-0059](0059-content-graph-and-okf-alignment.md) and its addenda.
- `src/lib/page-formats.ts` (`pageFormatLinks`),
  `src/lib/okf-export/core.mjs` (`bundlePathOf`, `overviewPathOf`).
