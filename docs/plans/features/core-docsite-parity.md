---
title: Core docsite parity
description: "Close the gaps Spec Kitty core found moving from DocFX to doc-kitty, so a large site migrates without wrapper scripts."
doc_status: active
updated: 2026-12-27T00:00:00Z
type: Feature
kind: Feature
moscow:
  level: Should
  rationale: Spec Kitty core is the largest consumer, and each gap it hits today needs a wrapper script or a hand-written workaround on its side.
tags: [migration, parity, docfx, consumer]
related:
  - adr/0070-excluded-folders
  - adr/0071-legacy-html-redirects-as-flat-stubs
  - migrations/legacy-html-urls
  - plans/features/large-hubs
---

# Core docsite parity

Spec Kitty core moved its docsite from DocFX to doc-kitty. The move surfaced
gaps that core closes today with its own scripts: ADR ids across eras,
legacy frontmatter shapes, per-file exclusion, glossary layout, redirects for
directory URLs and a few rendering issues. This feature closes them in the
toolkit, so any site moving from another generator gets the same result.

Scope: Extended.

Epic: [#351](https://github.com/open-kitty/doc-kitty/issues/351), in the
milestone "Migration without shims". Tracker priority: P2.

## Shipped

- An `llms.txt` preamble (#265) and a tested `docsDir` outside the Astro
  project (#266), both in 0.9.0.
- A consumer's `starlight.head` adds to the toolkit's head entries (#295),
  in 0.9.0.
- Build-time diagram labels that are readable in dark mode and no longer
  clipped (#369, #370), in 0.9.0.
- A helper that migrates legacy frontmatter shapes (#357), unreleased.

## Open

- Date-sequence ADR ids with a cross-era duplicate check and an ADR index
  (#356).
- Per-file exclusion and an exported check that unpublished routes are absent
  (#312).
- Redirects for directory (trailing-slash) URLs (#399).
- A multi-file Contextive glossary and a configurable glossary path (#263), and
  a glossary hub as a card grid (#264).
- A gate for fallback and duplicate descriptions (#313), and nested persona
  slugs (#262).
- A site-wide version banner (#372) and audience areas in the sidebar (#373).
- Diagrams: click-to-zoom on narrow viewports (#371), author fonts (#412) and
  sequence-diagram font keys (#458).

Several of these children sit in other milestones too: the tracker files each
issue under the outcome it serves, and the epic keeps the core-parity view.
