---
title: Generated reference pages
description: "Reference pages rendered from committed source data (schemas, CLIs, configuration, event types, bibliographies), each with a drift check."
doc_status: active
updated: 2026-12-27T00:00:00Z
type: Feature
kind: Feature
moscow:
  level: Should
  rationale: The Open Kitty components document schemas, CLIs and configuration by hand today, and the hand-written pages drift from the source.
tags: [reference, generated, schema, cli, drift]
related:
  - adr/0087-generated-section-contract
  - plans/features/packs
  - plans/features/gherkin-feature-pages
---

# Generated reference pages

A site points the toolkit at committed source data, and the toolkit renders the
reference pages from it: a JSON-Schema directory, a CLI command dump,
configuration metadata, an event-type mapping or a bibliography. Every
generator follows one contract, [ADR-0087](../../adr/0087-generated-section-contract.md):
a generated stamp, a `--check` drift gate and an owner in the producer
registry. Packs and Gherkin pages already follow it.

Scope: Extended.

Epic: [#353](https://github.com/open-kitty/doc-kitty/issues/353), in the
milestone "Reference pages generated from source data". Tracker priority: P2.

## Shipped

- The generated-section contract, ADR-0087 (#359), in 0.8.0.

## Open

- JSON-Schema pages with family hubs and a drift check (#360), P2.
- A CLI reference from a committed command dump, with a freshness gate (#361),
  P2.
- A configuration-properties table (#362) and an event-type catalog block
  (#363).
- Bibliography pages: one per catalog entry, a references hub and typed
  reference links (#289).
- Javadoc-style code references resolved to source links (#409).
