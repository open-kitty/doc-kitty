---
title: Roadmap
description: "Phased plan for doc-kitty: the tracker's outcome milestones, the epics under them, and each feature's MoSCoW priority and status."
doc_status: active
updated: 2026-12-31T00:00:00Z
type: Plan
kind: Planning
authors:
  - human:stijn
related:
  - architecture/ci-cd-pipeline-design
  - adr/0010-planning-kinds-and-moscow
---

# Roadmap

This plan splits the work into an MVP and an extended scope, and prioritizes each
feature with MoSCoW. The per-feature detail lives in [features](./features/README.md); the
reasoning behind the shape lives in the [decision records](../adr/README.md).

**Status (2026-12-31): the toolkit is at `0.12.1`.** The
MVP and the whole first Should tier shipped by September 2026 (`0.1.0`).
November and December added OpenAPI pages, print and PDF output, a pack
reader, large-hub sidebars and listings, the MCP server package, and the
Kitty Variation staged as doctrine. `0.10.0` carries opt-in page comments
(#545), the full-width page frame as the default again (#547, ADR-0095),
command paths kept inside the project (#558), release tarballs with
`SHA256SUMS` (#552) and the move to the EUPL-1.2 licence (#542). `0.11.0`
adds an optional title backdrop (#562, ADR-0097), labelled table scroll
regions with opt-in stacked rows (#564, ADR-0098) and visible footer group
headings (#563), and fixes hero and share images for any `docsDir` (#561).
`0.12.0` adds supported ways to extend a site from outside the toolkit
(#577, #578, #595, #596) and moves to Pagefind 1.6.0 (#588). `0.12.1` marks
the MCP tools as read-only (#617) and gives a PlantUML diagram 20 seconds to
render (#590). See [Where we are now](#where-we-are-now-2026-12-31).

**Source of truth.** The [tracker](https://github.com/open-kitty/doc-kitty/issues)
holds the work: its milestones, epics and priorities, as re-triaged on
2026-12-27. This page summarises them and links each epic. When the two
disagree, the tracker wins and this page is out of date. A feature's MoSCoW
level follows its epic's tracker priority: P0 and P1 are Must, P2 is Should,
P3 is Could.

(This is a `Planning` page and its features are `Feature` pages per
[ADR-0010](../adr/0010-planning-kinds-and-moscow.md).)

## Cross-cutting priority — CI/CD

Regardless of feature order, a working, path-efficient CI/CD pipeline is the
primary concern (tests, doc sanity, example deployment). See
[CI/CD Pipeline](../architecture/ci-cd-pipeline-design.md). It shapes the repo layout and
every feature's definition of done.

## Decisions

The decisions behind this plan are ADRs, not prose here:

- [ADR-0004](../adr/0004-amend-common-docs-as-extensible-variation.md) — amend
  Common Docs; `presentations/` and the `_meta/` registry.
- [ADR-0005](../adr/0005-frontmatter-doc-status-and-divio-type.md) /
  [ADR-0009](../adr/0009-finalize-metadata-contract.md) — the frontmatter contract
  (`doc_status`, `kind`, and the rest).
- [ADR-0006](../adr/0006-direct-render-default-projection-deferred.md) — direct
  render by default; projection deferred.
- [ADR-0007](../adr/0007-ci-cd-path-scoped-lanes.md) — the CI/CD strategy.
- [ADR-0008](../adr/0008-swappable-theme-layer.md) — the swappable theme layer.
- [ADR-0010](../adr/0010-planning-kinds-and-moscow.md) — planning kinds and the
  `moscow` field.

## Scope

### MVP — a minimal viable docsite

The docsite that renders a DocKitty tree well and serves agents: render
the `docs/` tree (README-as-index), the metadata model and chrome, the generators,
a swappable theme, audience targeting with rendered relationships and external
references, slide decks, and the CI/CD that keeps it green. Markua support is the
near-term focus and rides just behind the core.

### Extended scope

Everything that makes the docsite richer or turns it into a repository portal:
diagrams, glossary, the doctrine variation, the realistic example content, and the
status/QA/ticketing portals.

### Out of scope (this cycle)

Three things stay **Won't**:

- **Selective and redacted publishing (the projection pipeline, M8).** It is only
  needed to publish a filtered subset of a private tree. Per-file exclusion
  (#312) and drafts in the OKF export (#309, now #476) are not a projection
  pipeline: they filter or list pages of the same tree, and redact nothing.
- **An in-tool book or manuscript content type.** It competes with Leanpub, which
  we are not doing. Print and PDF output of the docsite, including a PDF of the
  whole site, **is** in scope through epic #377. #384 (PDF/UA through pandoc and
  Typst) reopens only that archival output route, and only through its own ADR
  (Operator ruling D5, 2026-11-21).
- **New EU DPA / TOM work.** The measures field, the measures catalog, the TOM
  annex export and the sub-processor catalog shipped (0.8.0 and 0.9.0) and stay
  as opt-ins. The Operator retired the "Compliance documentation" milestone and
  epic #400 on 2026-12-27; their remaining maintenance issues moved to the
  functional milestones.

> **Note — Markua support ≠ an in-tool book type.** Declining an in-tool
> book/manuscript type does **not** forgo Leanpub. Markua support (below,
> Should/MVP) keeps the docs source **Markua-clean**, which makes **authoring a
> book or course on Leanpub from the same source materially easier** later — an
> export/reuse path, not doc-kitty becoming a publisher. That Leanpub-export
> dividend is in scope *because* Markua is; the in-tool book *content type* stays
> out.

## Milestones (the tracker)

The tracker groups open work into outcome milestones. Each says when it is done.
Counts are of open issues on 2026-12-27.

| Milestone | Done when | Epics | Open (by priority) |
|---|---|---|---|
| [Consumer sites build safely and quietly](https://github.com/open-kitty/doc-kitty/milestone/3) | A consumer installs, builds and deploys with no toolkit warnings and no duplicated or advisory-affected dependencies. | — | 10 (P1 1, P2 6, P3 3) |
| [Diagrams are legible everywhere](https://github.com/open-kitty/doc-kitty/milestone/4) | Diagram labels are readable in both themes, on narrow viewports and in print, and source errors are reported before the build. | — | 5 (P2 1, P3 4) |
| [Authors get actionable feedback](https://github.com/open-kitty/doc-kitty/milestone/5) | Every validator, scaffold and gate names the problem and the fix, and refuses unsafe input. | — | 7 (P2 2, P3 5) |
| [Navigation and listings fit the site](https://github.com/open-kitty/doc-kitty/milestone/6) | Hubs, sidebars, groupings, tags and draft visibility follow a site's logical structure and scale. | [#340](https://github.com/open-kitty/doc-kitty/issues/340) | 15 (P2 7, P3 8) |
| [Agents retrieve faithfully](https://github.com/open-kitty/doc-kitty/milestone/7) | `llms.txt`, the agent API, the OKF export and the MCP server give agents accurate, complete and scalable access. | [#352](https://github.com/open-kitty/doc-kitty/issues/352), [#286](https://github.com/open-kitty/doc-kitty/issues/286) | 11 (P2 4, P3 7) |
| [Reference pages generated from source data](https://github.com/open-kitty/doc-kitty/milestone/8) | Schemas, CLIs, configuration, event types, bibliographies and code references render from source data, with a drift check. | [#353](https://github.com/open-kitty/doc-kitty/issues/353) | 10 (P2 3, P3 7) |
| [Ways of working and work records rendered](https://github.com/open-kitty/doc-kitty/milestone/9) | Packs, a repository's active charter, an organisation's effective set and its Missions and Ops render from the owning component's contract. | [#328](https://github.com/open-kitty/doc-kitty/issues/328), [#345](https://github.com/open-kitty/doc-kitty/issues/345) | 15 (P2 3, P3 12) |
| [Print and PDF](https://github.com/open-kitty/doc-kitty/milestone/10) | A section prints cleanly, and CI produces a deterministic, verified PDF per section. | [#377](https://github.com/open-kitty/doc-kitty/issues/377) | 6 (P2 1, P3 5) |
| [Readers can respond](https://github.com/open-kitty/doc-kitty/milestone/11) | A page can offer edit links and comments under one opt-in feedback contract. | [#318](https://github.com/open-kitty/doc-kitty/issues/318) | 8 (P2 1, P3 7) |
| [Migration without shims](https://github.com/open-kitty/doc-kitty/milestone/13) | A site moving from another generator, such as DocFX, needs no wrapper scripts. | [#351](https://github.com/open-kitty/doc-kitty/issues/351) | 6 (P2 3, P3 3) |
| [Toolkit verification and docs tell the truth](https://github.com/open-kitty/doc-kitty/milestone/14) | Every CI lane checks what it claims, and the toolkit's own docs, plans and doctrine match current behaviour, each with one owner. | [#355](https://github.com/open-kitty/doc-kitty/issues/355) | 8 (P1 1, P2 2, P3 5) |

The two P1 items are #539 (replace the theme derived from spec-kitty-design
with an Open Kitty overlay, ADR first) and #407 (this refresh). The first three
milestones have no epic: their issues stand alone.

## Prioritized features (MoSCoW)

| Feature | Epic or mission | MoSCoW | Scope | Status | Rationale |
|---|---|---|---|---|---|
| Common Docs rendering (README-as-index) | — | Must | MVP | ✅ Done | The base; a docsite that does not render the tree is nothing. |
| CI/CD pipeline | M0 | Must | MVP | ✅ Done | The harness every feature lands on; the stated primary concern. |
| Metadata model + chrome | M1 | Must | MVP | ✅ Done | The contract every other feature reads and renders from. |
| Generators: RSS + llms.txt | — | Must | MVP | ✅ Done | The agent- and human-facing discovery basics. |
| Generated sitemap + HATEOAS read API | — | Should | Extended | ✅ Done | SEO sitemap and the enriched machine-readable (`_links`) agent-API both ship; the relations are in [ADR-0058](../adr/0058-build-state-owner-and-config-split.md). |
| Component system + swappable theme | M2 | Must | MVP | ✅ Done | Theme swappability is a hard requirement (ADR-0008); per-kind layouts underpin later features. |
| Markua syntax support (subset) | — | Should | MVP | ✅ Done | Near-term focus and Leanpub compatibility; ADR-0030, plus opt-in footnotes (ADR-0041). |
| Audience + related + external references | M3 | Must | MVP | ✅ Done | Core to the human-first, agent-supported promise: audience targeting and rendered relationships. |
| Slide decks (reveal.js) | M6 | Must | MVP | ✅ Done | Presentations are a first-class output pillar; static reveal.js out-of-frame route. |
| Diagrams (Mermaid + PlantUML) | M5 / #13 | Should | Extended | ✅ Done | Client-side (M5) then build-time static SVG (#13, ADR-0040), self-contained, dual-mode. Legibility follow-ups are in the milestone "Diagrams are legible everywhere". |
| Glossary + Contextive | M4 | Should | Extended | ✅ Done | Ubiquitous-language support; multi-context autolinking, hover preview, `:term` directive. |
| Example content from ars-rethorica | ars-rethorica-example | Could | Extended | ✅ Done | The ars-rethorica showcase corpus (Introduction, Preamble, Book I 15 chapters, Book II/III landings, generated rhetoric glossary, two reader personas). |
| Doctrine variation | M7 | Should | Extended | ✅ Done | Native `_meta/charter.yaml` governs the whole convention (#100, ADR-0042). The Kitty Variation is also staged as pack-ready doctrine (#467, #503), and Doc Kitty holds the Kitty Variation doctrine (#507). |
| Gherkin feature pages | — | Should | Extended | ✅ Done | Opt-in `gherkin` preset: `.feature` files become glossary-linked `Specification` pages with a `--check` drift gate (ADR-0046). |
| Gherkin scenario results | #162 | Could | Extended | ✅ Done | `gherkin.results`: each scenario's last result from the site's Cucumber report (ADR-0055). |
| [OpenAPI reference pages](../architecture/openapi-pages.md) | #285 | Should | Extended | ✅ Done | Versioned API reference from OpenAPI files, in every agent surface (0.6.0, 0.7.0; ADR-0078). |
| Consumer upgrade and conformance | #354 | Should | Extended | ✅ Done | The open-packs and charter sites upgraded (#365, #367); the events and core upgrades closed as not planned. Closed 2026-12-19; the conformance report bin (#364) moved to "Migration without shims". |
| [Kitty packs](./features/packs.md) | #328 | Should | Extended | 🚧 In progress | The pack reader shipped (0.8.0); pack pages at parity with open-packs' generator (#338) are next. |
| [Core docsite parity](./features/core-docsite-parity.md) | #351 | Should | Extended | 🚧 In progress | Spec Kitty core's DocFX gaps, closed in the toolkit instead of in core's scripts. |
| [Agent retrieval fidelity](./features/agent-retrieval-fidelity.md) | #352 | Should | Extended | 🚧 In progress | Every agent route answers as well as the Markdown tree. |
| [Generated reference pages](./features/generated-reference.md) | #353 | Should | Extended | 🚧 In progress | The generated-section contract (ADR-0087) shipped; the schema and CLI generators are next. |
| [Page feedback](./features/page-feedback.md) | #318 | Should | Extended | 🚧 In progress | Page comments through giscus landed for 0.10.0 (#545, ADR-0094); the edit link and section comments remain. |
| [Print and PDF output](./features/print-and-pdf.md) | #377 | Could | Extended | 🚧 In progress | Print layer, section routes and the CI PDF lane shipped (0.8.0); making the PDF check required (#381) and paged-media polish remain. |
| [Large hubs](./features/large-hubs.md) | #340 | Could | Extended | 🚧 In progress | Sidebar child cap (0.8.0) and paged listing (0.8.1) shipped; progressive listing (#343) remains. |
| Corpus scale and fidelity | [#286](https://github.com/open-kitty/doc-kitty/issues/286) | Could | Extended | ⛔ Not started | Agent surfaces past a few thousand pages, charter-added types and kinds, and on-page `sources` and `verified`. |
| doc-kitty repo health | [#355](https://github.com/open-kitty/doc-kitty/issues/355) | Could | — | 🚧 In progress | Own docs, tests, CI and OpenAPI hardening; includes the Sätteri port (#148, deferred until Astro removes the old options or Sätteri's plugin API is stable). |
| [Missions and Ops pages](./features/mission-status-portal.md) | #345 | Could | Extended | 📋 Planned, deferred | The ADR shipped (0.8.0, ADR-0082); slices 2–4 are held by Clear Bearings G1 and wait on core asks spec-kitty#7627–#7629. #350 (roadmap pages read from the tracker) sits here and needs a design pass. |
| QA portal | — | Could | Extended | 📐 Design-only | Repository portal; depends on CI test artifacts. |
| Ticketing report | — | Could | Extended | 📐 Design-only | Repository portal; adaptor work, GitHub first. |
| Selective/redacted publishing (projection) | M8 | Won't | Out | ⏸ Deferred | Only needed to publish a filtered subset of a private tree; revisit on demand. |
| Book / manuscript content type | — | Won't | Out | ⏸ Deferred | Competes with Leanpub; we stay docsite + presentations. Print and PDF output is in scope (#377). |
| EU DPA / TOM support | #400 | Won't | Out | ⏸ Retired | Shipped as opt-ins (ADR-0080, [research](../architecture/research/eu-dpa-compatibility.md)); no new work (2026-12-27). Won't because the epic was closed as not planned, not by the priority rule. |

Status legend: ✅ Done · 🚧 In progress (some slices shipped) · 📋 Planned
(designed and filed, no slice delivered beyond its ADR) · ⛔ Not started ·
📐 Design-only (spec'd, no delivered code) · ⏸ Deferred or retired (Won't).
A status followed by "deferred" (as in 📋 Planned, deferred) marks an epic
that carries `status:deferred` in the tracker.

Not every open issue has an epic. Two that the plans name: #289 (bibliography
pages) sits under generated reference (#353), and #350 under Missions and Ops
pages (#345). #104 (adopting the `@spec-kitty` design packages) closed as not
planned on 2026-12-27: a theme lives in its own package now, and the toolkit
never depends on one.

## Adoption enablers (from the spec-kitty proving ground)

*A dated record from September 2026, kept for history. The productization it
called for landed with `0.1.0` and the consumption test.*

The spec-kitty adoption study
([research](../architecture/research/spec-kitty-adoption-proof.md)) surfaced a set
of **doc-kitty-side changes that reduce adoption friction for a real, large
consumer** — most of which also fix doc-kitty's own bugs (a dogfooding dividend).
**All eight are now landed** (the tracker carries no open adoption issues).

| Enabler | Friction it removes | Status |
|---|---|---|
| Loader accepts `index.md` as the section index (alongside `README.md`) | Spares an adopter renaming ~60 section indexes + rewriting ~1,589 links/redirects | ✅ [#37](https://github.com/open-kitty/doc-kitty/issues/37) |
| `type`/`kind` optional + `type` derived from the section registry | Avoids forcing two required frontmatter fields onto a large corpus (~790 docs) | ✅ [#38](https://github.com/open-kitty/doc-kitty/issues/38) |
| Add `durable` to the `doc_status` enum | Never-retire throughline docs otherwise hard-fail the schema | ✅ [#39](https://github.com/open-kitty/doc-kitty/issues/39) |
| Overridable `type`/`kind` vocabulary (neutralize `Feature` for Mission-canon adopters) | Lets a canon-bound adopter avoid a prohibited term; fixes an internal inconsistency | ✅ [#40](https://github.com/open-kitty/doc-kitty/issues/40) |
| Tolerate `adr/<era>/NNNN-` ADR paths | Adopters with >100 era-partitioned ADRs keep their structure | ✅ [#41](https://github.com/open-kitty/doc-kitty/issues/41) |
| First-class redirect-coverage gate for migrating adopters | The highest-risk migration item (URL-scheme change) had no equivalent | ✅ [#42](https://github.com/open-kitty/doc-kitty/issues/42) — `check-redirect-coverage.mjs` |
| Resolve LICENSE (`UNLICENSED` → add LICENSE file) | Hard blocker: no adopter can vendor doc-kitty code until licensed | ✅ [#43](https://github.com/open-kitty/doc-kitty/issues/43) — MIT, PR #74/#75 |
| Doc-honesty fixes (ADR-0030 in index; `AGENTS.md` `status`→`doc_status` + full section list; README "early scaffold" drift) | Curated-not-wiki integrity — the repo's own convention | ✅ [#44](https://github.com/open-kitty/doc-kitty/issues/44) |

Both hard gates from the study — **LICENSE (#43)** and the **redirect-coverage
gate (#42)** — are cleared. The loader/vocab/enum items (#37–#41) that shrink
adopter churn and the doc-honesty items (#44) are all merged. What the study
still flags as *unproven* is the reuse ceiling: the toolkit is exercised at
**N=1** (only the spec-kitty brand theme is instantiated; the `consumer` layer is
a contract, not a fleet), and there is **no versioned, install-provable release**.
Those two are what the productization step closed.

## Where we are now (2026-12-31)

The toolkit is at **`0.12.1`** (2026-12-31). Since `0.1.0` in September it has
had a release every week or two: OpenAPI pages (`0.6.0`, `0.7.0`), print and
PDF output, the pack reader, the sidebar child cap and the Kitty Variation
staged as doctrine (`0.8.0`), paged hub listings (`0.8.1`), the move to the
`open-kitty` organisation and `@open-kitty/doc-toolkit` (`0.8.2`), the agent
skills in the package (`0.8.4`), the published MCP server and the sub-processor
catalog (`0.9.0`), themes in their own package (`0.9.1`), and page comments,
the full-width frame default, confined command paths and the EUPL-1.2 licence
(`0.10.0`), the title backdrop, table scroll regions and footer headings
(`0.11.0`), and the extension points for sites and theme packages (`0.12.0`). The
[changelog](../changelog/releases.md) has every entry.

**`0.12.1` shipped** two small changes: the MCP server marks its tools as
read-only and tells a connecting agent how to use it (#617), and a PlantUML
diagram gets 20 seconds to render instead of 10 (#590).

**`0.12.0` shipped** ways to extend a site without forking the toolkit: its own
directives (#577, [ADR-0101](../adr/0101-site-directive-plugins.md)),
frontmatter fields (#578), page types and kinds
(#278, [ADR-0102](../adr/0102-charter-adds-types-and-kinds.md)) and machine
routes (#595), and more for a theme in its own package (#581). The consumer
guide lists the
[supported extension points](../guides/consumer-setup.md#extension-points)
(#596). Source links work for self-hosted git servers (#579), and Pagefind
1.6.0 ends the rare builds with an empty search file (#588). Nothing in it is
marked breaking.

**`0.11.0` shipped** Operation Open Door (#569): an optional title backdrop
(#562, [ADR-0097](../adr/0097-optional-title-backdrop.md)), tables in labelled
scroll regions with opt-in stacked rows
(#564, [ADR-0098](../adr/0098-table-scroll-regions-and-stacked-rows.md)),
visible footer group headings (#563), an index page's OKF link to its own body
(#565, [ADR-0099](../adr/0099-index-page-okf-link-names-its-readme-body.md)),
and hero, share and Persona images for a `docsDir` outside `docs/` (#561).
The table and footer wrappers and the removed image helpers are breaking for
sites whose own CSS or code reaches into them; the
[migration guide](../migrations/table-and-footer-wrappers.md) lists the
changes.

**`0.10.0` shipped** opt-in page comments through giscus (#545,
[ADR-0094](../adr/0094-page-comments-through-hosted-giscus.md)), the full-width
page frame as the default again (#547, ADR-0095, superseding ADR-0064), command
paths kept inside the project (#558) and the EUPL-1.2 licence (#542). The
[changelog](../changelog/releases.md) lists the breaking changes and their
migration guides.

**What is next by priority.** The P1 work is #539, an Open Kitty theme overlay
to replace the theme derived from spec-kitty-design (ADR first), and #407, this
refresh. The P2 work spreads across the milestones above: dependency fixes for
consumers (#506, #531), the agent-retrieval items, the schema and CLI reference
generators, pack pages (#338), navigation groups and collections (#463, #478),
and path confinement for the commands (#457).

**Held.** The Missions and Ops pages (#345) wait on Clear Bearings G1 and on
core's export. The QA portal and the ticketing report stay design-only.

Deferred, unchanged: selective/redacted publishing (projection, M8) and an
in-tool book type both stay **Won't**. EU DPA / TOM support is retired as a
line of work and stays as shipped opt-ins.
