---
title: doc-kitty issue triage, 27 December 2026
description: Type, priority, milestone and disposition for every open issue in open-kitty/doc-kitty, with the decisions that need the Operator.
---

# doc-kitty issue triage, 27 December 2026

**Read-only advice. Nothing has been changed on GitHub.** I apply changes only once the Operator confirms a specific list.

- Op: `01MAV6X9VW69RGY2M4G92HMKMH` (Spec Kitty dispatch, on local topic branch `op/issue-triage-1798357032`).
- Baseline: `open-kitty/doc-kitty` `main` at `e51c060` (0 commits behind origin). 107 open issues, read 27 Dec 07:00–08:10 UTC. No issue closed or opened during the pass (re-checked at the end).
- Method: three read-only triage agents (planner-priti, loaded via `spec-kitty agent profile show` and `charter context --action plan`), one opposed reviewer, and a comparison with the dispatcher's unreviewed first pass (`wayfinder@ops/triage-first-pass-2026-12-27`, `doc-kitty.jsonl`). The two passes disagreed on 40 rows. The opposed reviewer settled each one, and its verdicts are applied below.
- Working files: `merged.tsv` (squad rows), `opposed-review.md` (verdicts with evidence), `firstpass.jsonl`, `issues/<N>.md`, all in this folder.

## 1. Headline

- **Milestones already exist.** doc-kitty has 12 functional milestones (#3–#14) with "Done when" text, and 104 of the 107 issues already carry one. No new milestone is proposed. The first pass proposed one, "Open Kitty theme with clean provenance", for #533, #535 and #539. The reviewer rejected it because a brand milestone contradicts Doc Kitty's neutrality; those three go to **M1 Consumer sites build safely and quietly**.
- **Wayfinder's roadmap names no Doc Kitty work.** It is about Core and Charter integration. Priorities here are set against what Wayfinder does say about Doc Kitty:
  - Doc Kitty is a *general-purpose documentation toolkit*. Organisations "document [their ways of working] with Doc Kitty".
  - Keystone D1: render the owner's *published* contract and never duplicate it.
  - Open Reach: Doc Kitty's MCP server is the *one* recommended MCP server, once it carries each page's standing and installs without a token. Further MCP and portal work should wait.
  - Forward Bearings D1–D4: central security fixes, true published facts, and one owner for the doctrine.
  - Missions/Ops pages are held by Clear Bearings G1, and Core is mid-rebuild.
- **The backlog is mostly healthy and mostly P3.** Result: 2 P1, 31 P2, 74 P3. By class: 74 live work, 8 live defects, 21 deferred (6 newly proposed for compliance, 4 for page feedback, 3 for Missions/TOM), 3 responsibility questions, and 1 superseded.
- **Few closures.** Of the 107 issues, two close (#104 now, #532 if the Operator rules), and two more close once a stated condition is met (#357, #381). The low number reflects careful triage in November and December, not a lack of checking: the reviewer spot-checked 14 "keep" rows against main, and all 14 are still live.
- **P0: none.** No live defect trips a P0 criterion. The security items (#457 path confinement, #506 dependency advisories, #303 cache trust) are P2 or P3. #506 no longer contains an RCE because #515 raised the astro floor.

## 2. Changes proposed (25 issues)

**Closes**
- **#104** — close not planned (superseded). PR #534 (30e5778) put a theme in its own package, and `docs/architecture/theming.md:411-432` says "the toolkit never depends on such a package". The issue's Reopen-when trigger has technically fired, because `@open-kitty/design` exists, but the delivered design went the other way. The close comment says so.
- **#532** — close not planned, **if the Operator rules that the acceptance record is not needed** (the body allows this). The work landed in 9a17b25 and is deployed (#510). The blocker, Core #7120, sits in a Core that is mid-rebuild.
- **#357** — close as completed, once the Operator confirms that no other retired frontmatter shape lacks a message. Both retired shapes found on main carry one: `src/lib/schema.ts:170` and `src/lib/vocabulary-loader.mjs:272-295`. The close comment names one leftover: `related: - ''` passes the shape check.
- **#381** — retype Feature→Task and lower P2→P3. Close it when `pdf` joins `ci-ok`'s needs (`ci.yml:708`). All 6 children are closed and the lane is green on main. Whether to add it is the Operator's ruling.

**Untriaged issues (#533, #535, #539)**
- **#539** — Task, **P1**, M1. `src/themes/spec-kitty/*` still ships in the public `./themes/*` export of an MIT package. Amend the scope and retitle:
  - `@open-kitty/design` 0.1.0 already holds the overlay, so `site/` consumes it rather than an in-repo overlay;
  - `example/` and the fixtures move to the neutral default;
  - `themes/spec-kitty` is removed. That is a breaking change to the export, so it needs a migration note and a version decision.
- **#533** — Task, P2, M1. **Narrow, don't close.**
  - Item 3 is delivered (#538, 3e4dbd9).
  - Item 4 is #539.
  - Items 1–2 are still live: `brand.css:20` says "PROPRIETARY FONTS", and `deck.css:56-57` puts Swansea first. They take minutes and remove the hazard of redistributing an All Rights Reserved font before #539 lands.
  - Make it a sub-issue of #539.
- **#535** — Feature, P2, M1. Its item 5 targets the theme #539 deletes, so reword item 5 or block the issue on #539.

**Priority**
- **#407 P2→P1.** `docs/plans/roadmap.md` still shows status 0.1.0 (dated 19 Sep), 0.9.1 has shipped, and the plans are now public (#510). Forward Bearings D3 asks for published facts to be true.
- **#466 P1→P2.** Both packages are recorded as public (`releasing.md:75-76`), and #536 verified an install from another repository. What remains is the fork-PR check and the org owner's check by hand.
- **P2→P3, no live consumer or blocked upstream:**
  - #262 and #263 — the DocFX migration's consumer needs no workaround.
  - #279 and #280 — their only consumer was the retired Brain Kitty prototype.
  - #281 and #286 — no ecosystem site is near a few thousand pages.
  - #150, #319 and #325 — no consumer is asking for page feedback.
  - #289, #331 and #278.
  - #340 — child cap and paged listing are shipped.
  - #345 — held by G1.
  - #364 — parent closed, and the duplicate-ADR part shipped in #471.
  - #377 — only the `ci-ok` toggle and optional polish remain.
- **Kept at P2 after the review:** #478 Collections. The reviewer rejected the cut to P3: 140 of Wayfinder's 150 published pages carry tags, and its hubs repeat those groupings by hand.

**Type**
- **#408 Feature→Bug, P2.** Publishing is delivered (#499, #530). What remains is protocol negotiation: a client asking for MCP revision 2026-07-28 gets 2025-11-25 back, `mcp/README.md:18-23` claims 2026-07-28, and no test covers it. *An alternative: close it as completed and file a fresh Bug.*
- **#419 Task→Bug.** `src/lib/packs/read.mjs:507` takes each manifest id without comparing it to the id the file walk works out (:388), so a manifest with wrong ids can still verify.
- **#351 Task→Feature.** It is a capability epic.

**Deferrals.** Each gets `status:deferred` and a "Reopen when:" line. A person sets the label.
- **#437, #440, #441, #447, #456, #461** (compliance follow-ups). Also make them sub-issues of #400, so they follow its ruling. Reopen when the #400 ruling keeps DPA/TOM in scope **and** a consumer site uses `tom_classification`. None does at e51c060.
- **#320, #321, #323, #324** (later page-feedback slices). Reopen when #150 or #319 has shipped. This is the pattern #322 already uses.
- **#345, #347** (Missions and Ops). Reopen when Clear Bearings G1 is released and Core publishes its mission-record contract.
- **#404** (shared organisation TOM bundle). Reopen with #400's ruling.

**Refresh the evidence (no change of priority)**
- **#506** — the audit in the body is stale. `pnpm audit --prod` finds 0 critical, 20 high, 23 moderate and 12 low.
  - The high-severity findings come through the toolkit's own dependencies: js-yaml via gray-matter, and dompurify and es-toolkit via the exact `mermaid` 11.17.1 pin, which consumers cannot move past.
  - The listed semver, css-what and katex findings are now only moderate or low.
  - It stays P2.
- **#531** — still live after #540. `openapi-reference.md:51` still tells consumers to install `markdown-satteri@0.4.4`.
- **#264** — its body says to style with `specKittyTheme`. Reword it to the active theme's `--dk-*` tokens.

## 3. Decisions that need the Operator

1. **#400, DPA/TOM scope** (wayfinder#134). Does EU DPA/TOM documentation belong in a general-purpose Doc Kitty after the wind-down? The recommendation is to keep the opt-in parts that have shipped and defer the rest, as above. This decides whether milestone M10 "Compliance documentation" (#12) stays open. No positive evidence was found that it was a Spec Kitty Inc.-only need.
2. **#539 scope and version.** Confirm that `site/` uses `@open-kitty/design`, that `example/` uses the neutral default, and that `themes/spec-kitty` is removed in a breaking release with a migration guide. Confirm P1.
3. **#532.** Is the acceptance record needed? If not, it closes as not planned.
4. **#381 and #377.** Should `pdf` become a required need of `ci-ok`?
5. **#507, the doctrine held twice** (wayfinder#132, Forward Bearings D4). Who is the one owner: doc-kitty `doctrine/` or open-packs `writing`?
6. **#351, the DocFX migration.** Is Core's DocFX→Doc Kitty migration still a live consumer while Core rebuilds? This decides #262, #263, #264, #312 and #313, whose evidence links still point at the retired org.
7. **#361.** Lower to P3, or block it until Core publishes its CLI dump schema? It renders a Core format during the rebuild, the same risk as #345 (Keystone D1).
8. **#286.** Keep the corpus-scale epic at P3, or close it? Its driver (Brain Kitty provenance) is retired.
9. **#408.** Retype to Bug, or close it as completed and file a fresh Bug?
10. **#476**, the D10 ruling on listing published drafts. **#463**, choose design option C or B and commission an ADR; design it together with #373.
11. **#328.** Should ADR-0079 be amended? `ADR-0079` l.276 and `packs.md:47,128` still say to read `.kittify/`, against Keystone D1. Also drop the dropped "active charter" half from the epic's title.
12. **#350.** Keep it under #345, or detach it? It reads the tracker, not Core's records, so G1 does not hold it.
13. Smaller items:
    - #528 — retire the tsc ratchet, or restructure its baseline.
    - #457 — offer a `--root` escape?
    - #458 — should C4 diagram fonts follow the toolkit's font?
    - #456 — item 1 changes a workflow file, and item 2 needs a choice of default.

## 4. Issues to file (gaps found, none exists today)

- **MCP tools return `doc_status` and `kind`.** File as a child of #352, under milestone M5 "Agents retrieve faithfully", at **P1** or P2. This is Open Reach's Step 0. The server loads `docStatus` (`mcp/src/corpus/snapshot.ts:72,221`), but no tool returns it (`mcp/src/surface/tools.ts:78-81,163-166`).
- **A token-free install route for the toolkit and the MCP server.** Pair it with the issue above. GitHub Packages always needs a token, so Open Reach's condition cannot be met there. The registry choice is the Operator's.

## 5. Clusters and relationships (no labels; apply as native links or cross-reference comments)

- **Card-grid hub:** #264, #343 and #289 should share one component.
- **Sidebar grouping:** #373 and #463 (related, not duplicates). Child-cap follow-ups #427, #428, #430, #431, #432 and #433 sit under #340.
- **Agent retrieval at scale:** #281, #310 and #308. #280's `related[].note` and #289's typed `rel` should become one shape.
- **Built-site checks:** #312 and #313 can share one exported check.
- **Dependency pins:** #506 and #531.
- **Theme:** #533 → #539, with #535 sequenced against #539.
- **Waiting on a decision (native `blocked_by`, not `status:blocked`):**
  - #150 and #319 wait on #325.
  - #331, #333, #334 and #335 wait on #338 and #339.
- **Blockers cleared:** #412's blocker #370 and #289's blocker #359 are closed, so both can start.
- **Stale epic checklist:** #355 shows six closed items as unticked.

## 6. Notes for the label-consistency session

- The legacy `bug` and `enhancement` labels are still on about 25 issues, among them #447, #457, #458, #461, #475–#486 and #409. They duplicate the native type.
- The legacy `epic` label is on none of the 12 epics. Parenting reads from native sub-issues, so this needs no fix. Note it only if the cross-repo convention keeps the label.
- doc-kitty has no area labels (for example theme, mcp, pdf).
- No label means "needs a design or ADR pass before it can be a Mission" (#350, #409, #463, #478).
- Fleet-era labels are present in the label set (`squad:*`, `needs:*`, `ready-for-squad`, `from:*`, `taken-by-human`, `track:convergence`, `qa:hold`). Retiring them is that session's to judge.

## 7. Limits

- Wayfinder issues #132–#134, Core #7120, open-kitty-design #9 and open-packs #254 returned HTTP 403 to this session. Rulings that depend on them are left with the Operator.
- `node_modules` is not installed, so the #408 negotiation defect was read from the code, not re-run.
- The squad, the reviewer and the first pass ran on the same model family. The reviewer was briefed to oppose the squad and changed 14 rows, but the review is not independent.
- Priorities for Feature and Task issues are planned-work order, not release gates. Wayfinder places no Doc Kitty work on the 4.0.0 path.

## Milestones (existing, abbreviated in the table)

| Short | Title |
|---|---|
| M1 (#3) | Consumer sites build safely and quietly |
| M2 (#4) | Diagrams are legible everywhere |
| M3 (#5) | Authors get actionable feedback |
| M4 (#6) | Navigation and listings fit the site |
| M5 (#7) | Agents retrieve faithfully |
| M6 (#8) | Reference pages generated from source data |
| M7 (#9) | Ways of working and work records rendered |
| M8 (#10) | Print and PDF |
| M9 (#11) | Readers can respond |
| M10 (#12) | Compliance documentation |
| M11 (#13) | Migration without shims |
| M12 (#14) | Toolkit verification and docs tell the truth |

## Per-issue table (107)

| # | Title | Type | Prio | MS | Class | Disposition | Change | Evidence / reason |
|---|---|---|---|---|---|---|---|---|
| #104 | [DKM15] Adopt @spec-kitty design packages across Doc Kitty layouts | Feature | P3 | M1 | superseded | close-not-planned | — | Delivered direction is the inverse: PR #534 (30e5778) puts a theme in its own package; docs/architecture/theming.md:411-432 "The toolkit never depends on such a package". The Reopen-when fired (@open-kitty/design exists), but the design went the other way: say so in the close comment. |
| #148 | Later: port DocKitty Markdown plugins to Sätteri | Task | P3 | M1 | deferred | keep | — | status:deferred with Reopen-when (Astro removes deprecated unified() options or Sätteri stable plugin API); parent #355; blocker #147 closed. P3: no removal announced, no user impact yet. |
| #150 | Page feedback: an "Edit this page" link for GitHub (feedback.editLink) | Feature | P3 | M9 | live work | keep | P2→P3 | Not on main: no editLink()/feedback in src/lib/page-formats.ts or config.ts (git grep e51c060); Starlight default EditLink only (src/components/Footer.astro:6). Gated by #325 ADR (none in docs/adr up to 0093). P2: first slice of #318, plan docs/plans/features/page-feedback.md MoSCoW Should. |
| #246 | Add a Playwright check for the JSON-diagram lightbox | Task | P3 | M2 | live work | keep | — | Behaviour present (src/lib/lightbox/lightbox.client.ts:173,192 dk-lightbox--native; dk-components.css:949) but tests/a11y/diagram.spec.ts:125 "Diagram lightbox (#185)" has no native/scroller case. Parent #355. P3: coverage gap, no reported breakage. Cluster with #371 (same describe block). |
| #262 | Nested persona slugs in `audience.profile` | Feature | P3 | M3 | live work | reprioritise | P2→P3 | resolveProfile is string concat (src/lib/metadata.ts:640-645), no nested-profile fixture in src/tests or example. Parent #351. P3: consumer says no shim needed ("may already work"), size S, evidence is code reading only; links still point at spec-kitty org. |
| #263 | Multi-file Contextive glossary (`imports:`) and a configurable glossar | Feature | P3 | M11 | live work | reprioritise | P2→P3 | Loader still reads one <root>/.contextive/definitions.yaml (src/lib/glossary/load.ts:24); no imports: handling, no glossary.path option. Parent #351. P3: consumer explicitly needs no shim (generates one definitions.yaml); related #266 (docsDir outside project) closed. |
| #264 | Glossary hub as a chromed card grid | Feature | P2 | M4 | live work | keep | — | No glossary card treatment; Hub uses HubCardList (src/layouts/Hub.astro:91). Rescoped 16 Nov to glossary only; parent #351. P2: operator-requested parity item. Body still says style with `specKittyTheme` — conflicts with neutrality (theming.md:430-432); should read "active theme's --dk-* tokens". Cluster: #343 (card layout for large hubs), #289 hub cards should share one card component. |
| #276 | deploy.yml: a docs-only push can cancel a waiting code deploy, leaving | Bug | P2 | M12 | live defect | keep | — | Still present: .github/workflows/deploy.yml concurrency group pages (l.29-31) and paths-filter diffs event.before..sha (comment l.37-40); scope narrowed 21 Dec to repo_meta-only pushes. Parent #355. P2: silent undeployed code but narrow trigger and workflow_dispatch workaround; not release-blocking. |
| #278 | Let a charter add page types and kinds (`vocabulary.types.add`, `kinds | Feature | P3 | M3 | live work | keep | P2→P3 | Only statuses has add (src/lib/effective-charter.mjs:30 "canonical ∪ added"; vocabulary-loader.mjs:441); no types/kinds add. Parent #286. P2: generic need (any generated corpus with its own taxonomy), small, unblocks #289 kind choice. |
| #279 | Render `sources` and `verified` on the page, not only in the agent API | Feature | P3 | M4 | live work | reprioritise | P2→P3 | No sources/verified rendering in src/components (MetadataBand.astro, OnThisPage.astro). Parent #286. P3: sole consumer is the brain-to-dockitty prototype; Brain Kitty product-line naming retired 25 Dec (wayfinder docs/architecture/system-context.md:132-137). Milestone fit is weak (page provenance is not navigation) but no better milestone exists. |
| #280 | Carry extension metadata, related notes and third-party generator stam | Feature | P3 | M5 | live work | reprioritise | P2→P3 | agent-page.ts rebuilds related without note (only measures note at src/lib/routes/agent-page.ts:91); OKF stamp from generatedFor (src/lib/okf-export/core.mjs:192). Parent #286. P3: prototype consumer only (see #279). Coordinate related[].note shape with #289's typed rel. |
| #281 | Agent surfaces at scale: `llms.txt` and `api/index.json` outgrow one r | Feature | P3 | M5 | live work | keep | P2→P3 | No size-aware llms.txt / api/sections shards / budget warning in src/lib/routes (git grep). #344 closed 19 Dec as duplicate of this. P2: milestone 7 Done-when says "scalable"; also hits OpenAPI/Gherkin at scale. Needs design decision (ADR-0003/0059, mcp/ reader). Cluster: #310 search artifact should fit the sharding; #308. |
| #286 | Epic: corpus scale and fidelity for large generated sites | Feature | P3 | M5 | live work | keep | P2→P3 | 4/4 children open (#278-#281). No `epic` label though the label exists. P2 tracks #281/#278. |
| #287 | PlantUML opt-in: let the include check take an operator-asserted servi | Feature | P3 | M1 | live work | keep | — | No asserted/--service-allowlist form in src (git grep); plantumlAllowExternal declared only (src/lib/config.ts:335-341). Parent #355. P3: opt-in path; sandbox default unaffected; #490 renders PlantUML in-toolkit. |
| #289 | Bibliography and reference pages: a page per catalog entry, a referenc | Feature | P3 | M6 | live work | keep | P2→P3 | Schema still CSL-lite authors/container/url (src/lib/metadata.ts:647-657; schema.ts:924-925); no entry pages or cited-by. Blocker #359 now closed (ADR-0087 accepted, PR #445/#454), so unblocked. Parent #353. P2: decided maintainer design (5 Nov), milestone 8 core item; breaking change needs migration guide. |
| #303 | OpenAPI: render every spec origin from its verified, digest-named cach | Bug | P3 | M6 | live defect | keep | — | Still present: src/lib/openapi/materialise.mjs:478 renderPath: spec.absPath; cache.mjs:124-131 readCacheVerified readFileSync with no lstat. Parent #355. P3: divergence mostly in astro dev; symlink swap needs node_modules write access (owner-trusted, ADR-0078). Not P0: no published-build corruption shown. |
| #304 | OpenAPI agent records: one projection for every surface (titles, URL f | Task | P3 | M5 | live work | keep | — | toOpenApiVersionRecord still in src/lib/routes/agent-index.ts:119, imported by agent-page.ts:37. Parent #355. P3: drift between surfaces, no consumer report. Related #311 (URL form) and #281 (section listing). |
| #305 | OpenAPI archive: derive route-safe labels from semver file names | Feature | P3 | M6 | live work | keep | — | No labelTransform in src (git grep). Parent #355. P3: workaround (rename files / dot-free capture) documented in #302 error. |
| #308 | MCP search_pages: opt-in body-text match | Feature | P3 | M5 | deferred | keep | — | status:deferred, Reopen-when the MCP and portals direction is decided (Forward Bearings "should deliberately wait"; Open Reach). Parent #352. P3 matches the wait. |
| #310 | Agent API: a static full-text search artifact | Feature | P3 | M5 | live work | keep | — | No /api/search.json route (git grep src). Parent #352. P3: static artifact (not a dynamic endpoint, so not caught by Open Reach's "no new endpoints"), but should follow #281's sharding decision. Cluster with #308 (same retrieval-experiment evidence). |
| #311 | Agent API: corpus links relative to the serving site, canonical URL ke | Feature | P2 | M5 | live work | keep | — | Hrefs still absolute on site: src/lib/routes/agent-index.ts:274-276 absolute(site,...); no canonical field. Parent #352. P2: milestone 7 Done-when names "points to the serving site"; silent wrong-version reads from previews/mirrors. |
| #312 | Per-file exclusion and an exported "unpublished routes are absent" bui | Feature | P2 | M11 | live work | keep | — | exclude still folders-only (src/lib/config.ts:442 "glob patterns are not accepted"); no dockitty-assert-unpublished bin in src/package.json:54-73; llms.txt "Full machine index" line unconditional (src/lib/routes/llms-txt.ts:145). #514 delivered the link check, not this. Parent #351. P2: consumer wrote its own check (a shim). |
| #313 | Gate for fallback and duplicate page descriptions | Feature | P2 | M3 | live work | keep | — | No description-fallback/duplicate rule in src/scripts (git grep). Parent #351. P2: replaces a DocFX SEO gate the consumer loses; cluster with #312 (same exported built-artifact bin). |
| #318 | Epic: page feedback — edit this page and comments | Feature | P3 | M9 | live work | keep | — | 0/8 children closed; plan docs/plans/features/page-feedback.md doc_status active. No `epic` label. P3 epic with P2 first slice (#150, #319, #325) is consistent. |
| #319 | Page feedback: page-level giscus comments (feedback.comments, scope: p | Feature | P3 | M9 | live work | keep | P2→P3 | No giscus in src (git grep). Parent #318; depends on #325. P2: first-implementation slice. |
| #320 | Page feedback: issue-link "Discuss" fallback for hosts other than GitH | Feature | P3 | M9 | deferred | defer | — | Later slice; needs #319's provider switch. Parent #318. Reopen when: #150 and #319 have shipped in a release (same pattern as #322's deferral). |
| #321 | Page feedback: section comments, one giscus thread per <slug>#<heading | Feature | P3 | M9 | deferred | defer | — | Extends #319 (not on main). Parent #318. Reopen when: #319 has shipped. |
| #322 | Page feedback: build-time ingest of discussion and PR feedback into pa | Feature | P3 | M9 | deferred | keep | — | status:deferred, Reopen-when #319 and #321 landed. Parent #318. |
| #323 | Page feedback: agent-prompt edit mode (editLink.mode: agent / both) | Feature | P3 | M9 | deferred | defer | — | Extends #150 (not on main). Parent #318. Reopen when: #150 has shipped. |
| #324 | Page feedback: GitLab/Bitbucket edit URLs and Hypothesis or self-hoste | Feature | P3 | M9 | deferred | defer | — | Generalises #150/#319 contracts (neither on main). Parent #318. Reopen when: #150 and #319 have shipped and a non-GitHub consumer asks. |
| #325 | Decision: the feedback config contract and per-page/per-section opt-ou | Task | P3 | M9 | live work | keep | P2→P3 | No feedback ADR in docs/adr (0001-0093). Gates #150 and #319. P2: decision blocking the first slice; must settle generated-page edit link (link to source vs hide). |
| #328 | Epic: first-class kitty packs — generated pack pages and a repository' | Feature | P2 | M7 | live work | keep | — | 9/17 children closed (#329,#330,#332 not_planned,#417,#418,#421-#424); open #338,#339,#331,#333,#334,#335,#419,#420. Scope narrowed 21 Dec to read via Charter's packs contract (Keystone D1). Outstanding: ADR-0079 (l.276) and docs/plans/features/packs.md:47,128 still prescribe reading .kittify/. No `epic` label. Title still names "active charter" half that was dropped. |
| #331 | Packs slice 5: DRG cross-links and backlinks | Feature | P3 | M7 | live work | keep | P2→P3 | No DRG/graph handling in src/lib/packs beyond the vendored contract (file-kinds.yaml:166 graph shards unmodelled). Depends on #339 (open). Parent #328. P2: in the packs critical path after #339. |
| #333 | Packs slice 7: git and bundle sources, publication policy | Feature | P3 | M7 | live work | keep | — | Narrowed 21 Dec to bundle/pre-resolved source + publication boundary (Saving Grace e7ad884e). Not on main (src/lib/packs has read.mjs only). Depends on #338. Parent #328. P3: after parity slice. |
| #334 | Packs slice 8: remaining kinds, search weighting and rename aliases | Feature | P3 | M7 | live work | keep | — | Depends on #339 (open). Parent #328. Acceptance names `spec-kitty-open-packs/packs/foundation/` (now open-kitty/open-packs) — wording refresh only. P3. |
| #335 | Packs slice 9: several versions of a pack | Feature | P3 | M7 | live work | keep | — | Narrowed 21 Dec to several pre-resolved sources. Depends on #333. Parent #328. P3: last slice. |
| #338 | Packs slice 3: pack pages at parity with gen_pack_reference.py | Feature | P2 | M7 | live work | keep | — | Not on main: no pack-page producer or dockitty-generate-pack-pages bin (src/package.json:54-73 has only dockitty-read-pack); reader #414/#425 landed. Reads Charter's published packs contract via vendored lock (ADR-0079), consistent with Keystone D1. P2: blocks open-packs#254 retiring its generator (not verifiable here: no session access to open-packs). |
| #339 | Packs slice 4: kind hubs and artefact pages | Feature | P3 | M7 | live work | keep | — | Depends on #338 (not started). P3: follows slice 3; no consumer waiting on artefact pages yet. |
| #340 | Epic: Large hubs | Feature | P3 | M4 | live work | reprioritise | P2→P3 | Slices 1-2 shipped (#426 child cap, #459 paged listing; #341/#342/#429/#434 closed; #344 closed duplicate). Open: #343 (P3) and follow-ups #427,#428,#430-#433. P3: the headline capability is on main; its scale driver (Missions/Ops pages) is held by Clear Bearings G1 (#345). No `epic` label. |
| #343 | Large hubs slice 3: progressive listing | Feature | P3 | M4 | live work | keep | — | Not on main (no hub index.json chunks / hub_layout). P3: progressive enhancement over a shipped paged listing; card-layout driver core#6941 partly tied to held mission grid. Cluster: #264 glossary card grid, #373 facets. |
| #345 | Epic: Missions and Ops pages | Feature | P3 | M7 | deferred | defer;reprioritise | P2→P3 | Held by Clear Bearings G1 (comment 19 Dec; wayfinder#133); src/lib/missions/ absent; Core mid-rebuild so the mission-status record format may move. Children #348/#349 already status:deferred. P3: nothing startable until G1. Reopen when: Clear Bearings G1 (wayfinder#133) rules on the producer for Missions/Ops pages. |
| #347 | Missions slice 2: mission reader and contract snapshot | Feature | P3 | M7 | deferred | defer | — | Scope narrowed 21 Dec to 'only if #345 survives G1'; siblings #348/#349 carry status:deferred, this one does not. P3 unchanged. Reopen when: G1 releases #345 and a published status presentation contract exists (spec-kitty-events bundles). |
| #348 | Missions slice 3: mission pages and status hub | Feature | P3 | M7 | deferred | keep | — | Already status:deferred with Reopen-when G1 releases #345 (21 Dec). P3: held. |
| #349 | Missions slice 4: Op ledger | Feature | P3 | M7 | deferred | keep | — | Already status:deferred with Reopen-when G1 releases #345 (21 Dec). P3: held. |
| #350 | Roadmap and planning pages from the tracker | Feature | P3 | M7 | live work | keep | — | Undesigned (open questions: token scope, drift gate, fit with docs/plans/features/ticketing-report.md, which has no issue). Parented under #345 (ruling 21 Nov) although it reads the tracker, not Core records, so G1's hold catches it by parenting only. P3: needs a design pass; Forward Bearings puts portals/dynamic endpoints in 'should wait'. |
| #351 | Epic: core docsite parity | Feature | P2 | M11 | live work | keep | type Task→Feature | 18 children, 5 closed (#265,#266,#295 via #526; #369/#370 via #511). Core transferred to open-kitty/spec-kitty (#538), so it remains a valid consumer. P2: core's ~45 home-grown checks persist until these land. No `epic` label; body slice list mixes diagram items (#371,#412,#458) that belong to milestone 4. |
| #352 | Epic: agent retrieval fidelity | Feature | P2 | M5 | live work | keep | — | Open: #358,#308,#310,#311,#408. P2: Open Reach names Doc Kitty's MCP the one recommended server once it carries standing (doc_status/kind) and installs without a token; mcp/src/surface/* never returns docStatus (only held in corpus/snapshot.ts:72,221) and no open issue tracks that. |
| #353 | Epic: generated reference pages | Feature | P2 | M6 | live work | keep | — | Contract ADR delivered (#359 closed; ADR-0087 via #445/#454). Producers #360-#363, #289, #409 open; no schema/CLI/config producer in src/. P2: milestone's core deliverable. No `epic` label. |
| #355 | Epic: doc-kitty repo health | Task | P3 | M12 | live work | keep | — | 11/20 closed. Open: #246,#276,#287,#303,#304,#305,#407,#148,#457. Body checklist stale: #448,#449,#450,#452,#460,#416 shown unticked but closed. P3: grouping epic. |
| #356 | Core parity: date-seq ADR ids (era-nested ADR hub) | Feature | P2 | M11 | live work | keep | — | Narrowed 21 Dec; --check-ids delivered (#471), recipe in docs/guides/consumer-setup.md. Remaining era-nested hub: fixture src/tests/fixtures/adr-date-named exists but no era-nesting test found in Hub/adr code. P2: core's ADR index (core#6942) still waits. |
| #357 | Core parity: migrate legacy frontmatter shapes | Feature | P3 | M11 | live work | keep | — | Narrowed 21 Dec to shapes Doc Kitty itself retired; one already has a named message (retired sha256 stamp, src/lib/schema.ts:170). P3: no consumer blocked. |
| #358 | Retrieval eval: four-route check | Task | P3 | M5 | live work | keep | — | No eval:retrieval script on main. Partly unblocked: #307/#309 closed, #310/#308 open. P3: guards fixes that are mostly still open; becomes more valuable once #308/#310/#311 land. |
| #360 | Generated reference: JSON-Schema directory pages | Feature | P2 | M6 | live work | keep | — | Contract (ADR-0087) now accepted, so unblocked; no producer on main. P2: two consumers (Events schema_pages.py, Charter 26 stubs). |
| #361 | Generated reference: CLI reference from a command dump | Feature | P2 | M6 | live work | keep | — | Unblocked by ADR-0087; not on main. P2: core's CLI reference stale (core#6835). Risk: Core mid-rebuild, so dump schema should be owner-published (Keystone D1). |
| #362 | Generated reference: configuration-properties table | Feature | P3 | M6 | live work | keep | — | Not on main. P3: single consumer (Charter #230), Spring-only. |
| #363 | Generated reference: event-type catalog block | Feature | P3 | M6 | live work | keep | — | Depends on #360. P3: single consumer (Events); Events integration deferred ecosystem-wide. |
| #364 | Conformance: dockitty-conformance report bin | Feature | P3 | M11 | live work | reprioritise | P2→P3 | No conformance bin in src/package.json. Former parent #354 closed 19 Dec, which kept this as a generic capability (loose now). Duplicate-ADR part already delivered (#471 --check-ids). P3: no consumer blocked; the four kitty repos already upgraded (#365,#367). |
| #371 | Diagrams on narrow viewports: click-to-zoom | Feature | P3 | M2 | live work | keep | — | Not on main. P3: an expand button exists (workaround). |
| #372 | Site-wide version banner | Feature | P2 | M4 | live work | keep | — | Narrowed 21 Dec; no versionBanner option in src. P2: core 4.x is still pre-release (rc9). Milestone fit is weak (not navigation/listing) but no better milestone exists. |
| #373 | Audience areas: sidebar groupings and Pagefind weighting | Feature | P2 | M4 | live work | keep | — | No `areas:` in sections code. P2: search ranking for user guides vs ADRs on consumer sites. Cluster with #463 (logical navigation groups independent of directories), not a duplicate. |
| #377 | Epic: print and PDF output | Feature | P3 | M8 | live work | reprioritise | P2→P3 | Delivered via #462 and #484: #378,#379,#380,#382 closed. Left: #381 (a ci-ok toggle), #383 (P3 optional), #384 (deferred). P3: remaining work is optional polish plus one operator toggle. No `epic` label. |
| #381 | PDF: CI lane for deterministic tagged PDFs | Task | P3 | M8 | live work | retype;reprioritise; close once pdf is in ci-ok needs | type Feature→Task, P2→P3 | All 6 children closed; ci.yml:708 needs list omits pdf (job :655); green on main e51c060..e8fb6e8. What remains is a workflow edit plus ci-ok-decision.mjs. ADR-0081 l.192 leaves the green-record period to the maintainers. P3: no consumer impact. |
| #383 | PDF: paged-media polish | Feature | P3 | M8 | live work | keep | — | Optional per epic; not on main. P3: polish. Could be deferred if no consumer asks. |
| #384 | Spike (deferred): archival PDF/UA | Task | P3 | M8 | deferred | keep | — | Already status:deferred, Reopen when a consumer needs a PDF/UA claim and an ADR reopens the route (21 Dec). P3. |
| #399 | Redirects: derive and gate directory URLs | Feature | P3 | M11 | live work | keep | — | check-redirect-coverage.mjs:136 handles legacy index.html stubs only; baseline still .html-oriented (src/lib/legacy-html-redirects.mjs). P3: core worked around in core#7777 (ruling 21 Nov). |
| #400 | Epic: EU DPA / TOM documentation | Feature | P2 | M10 | responsibility question | Operator ruling (scope) | — | 11/19 closed (#401 #455, #403 #512, #406 #415, #402 #446). Scope question recorded as wayfinder#134 (comment 21 Dec): is DPA/TOM in Doc Kitty's general-purpose scope? Not readable here (no session access). P2 held pending ruling. No `epic` label. |
| #404 | Shared organisation bundle: merge an organisation TOM annex | Feature | P3 | M10 | deferred | defer | — | Blocker #401 closed (#455) but needs a federation ADR and counsel ruling; scope of parent under wayfinder#134. P3. Reopen when: wayfinder#134 keeps DPA/TOM in Doc Kitty scope and a product site needs an inherited organisation annex. |
| #407 | Refresh docs/plans against the tracker | Task | P1 | M12 | live work | reprioritise | P2→P1 | docs/plans/roadmap.md still dated 2026-10-14 and says 'Status (2026-09-19)... cut at 0.1.0' (lines 4,21-27) while 0.9.1 shipped; the toolkit docs are now published (#510, ADR-0093). P1: published facts are false (Forward Bearings D3). Scope is itself stale: Missions row should be 'held (G1)' not 'planned'; #354 is closed; #384 deferred. |
| #408 | Publish doc-kitty-mcp and turn the llms.txt line back on | Bug | P2 | M5 | live defect | retype (or close completed and file a fresh Bug) | type Feature→Bug | Publishing delivered (#499, #530, llms-txt.ts:152). Left: a client asking for MCP 2026-07-28 gets 2025-11-25 back, while mcp/README.md:18-23 claims 2026-07-28; no test covers it. P2: the MCP is the one recommended server (Open Reach). |
| #409 | Resolve Javadoc-style {@link} code references | Feature | P3 | M6 | live work | keep | — | Not on main; inlineCode guard at src/lib/remark/glossary-autolink.internal.ts:73 per triage. P3: the body says low priority; nothing blocked. Legacy `enhancement` label duplicates the type. |
| #412 | Author-chosen fonts for Mermaid labels | Feature | P3 | M2 | live work | keep | — | Blocker #370 closed (#511), so now startable. P3: the toolkit pin keeps labels legible meanwhile. Cluster: #458 (sequence-diagram font keys). |
| #419 | Packs reader: cross-check manifest ids against the walk | Bug | P3 | M7 | live defect | retype | type Task→Bug | Still present: src/lib/packs/read.mjs:382-388 computes candidates' id, the checks at :457-475 compare kind and hash only, and :507 takes the manifest's e.id for the inventory. A manifest can verify with wrong ids (silent wrong result). P3: no published page yet consumes the inventory (#338 not built). |
| #420 | Producer registry: enforce that a producerScopes override narrows, nev | Task | P3 | M6 | live work | keep | — | src/lib/producers.mjs:163-173 checkOverrides still calls checkEntry({...producer,scope}) with no containment check vs registered scope; parent epic #328. P3: no consumer passes a moving override today; internal guard. |
| #427 | Sidebar child cap: match Starlight for prev: true, link-less and strin | Bug | P3 | M4 | live defect | keep | — | src/lib/route-shaping.ts:591-599 paginationFollow: `true` and `{}` fall through to `return false`; `!enabled` returns false first. Parent #340. P3: only capped-hub children, author-set edge values. |
| #428 | Sidebar child cap: locale-aware caps for untranslated hub indexes and  | Feature | P3 | M4 | live work | keep | — | Limit still documented in docs/guides/sidebar-child-cap.md; no locale merge in child-cap.ts. Parent #340. P3: multilingual capped hubs only; no known consumer. |
| #430 | Prev/next ownership on OpenAPI sites: the follow-up middleware overrid | Task | P3 | M4 | live work | keep | — | OpenAPI follow-up middleware from #426 still post-orders prev/next (dkHubOrder, src/lib/openapi-module.d.ts:16). Parent #340. P3: needs OpenAPI + capped hub + consumer routeMiddleware together. |
| #431 | Sidebar child cap: built-output test with OpenAPI plus titleIsIndex, i | Task | P3 | M12 | live work | keep | — | Test-coverage follow-up from PR #426; no such fixture variant on main. Parent #340. P3: behaviour covered by unit tests + example spec. |
| #432 | Refactor: move the dkRelabelled/dkHubOrder locals types out of openapi | Task | P3 | M4 | live work | keep | — | Still declared in src/lib/openapi-module.d.ts:14-16. Parent #340. P3: pure refactor, no behaviour change. |
| #433 | Refactor: share the i18n echoed-key guard between resolveIndexLabel an | Task | P3 | M4 | live work | keep | — | Two separate guards: src/lib/route-shaping.ts:237-240 and src/lib/child-cap.ts:88. Parent #340. P3: refactor; drift risk only. |
| #437 | Agent page measures: label fallback names a section index as <slug>.md | Bug | P3 | M3 | deferred | defer (status:deferred); sub-issue of #400 | — | Reopen when: the #400 ruling keeps DPA/TOM in Doc Kitty's scope and a consumer site uses tom_classification (none does at e51c060). |
| #440 | Measures loader cache: key on content (or size) as well as mtime under | Bug | P3 | M10 | deferred | defer (status:deferred); sub-issue of #400 | — | Reopen when: the #400 ruling keeps DPA/TOM in Doc Kitty's scope and a consumer site uses tom_classification (none does at e51c060). |
| #441 | Measures parity test: add draft pages, a ---prefixed consumer catalog  | Task | P3 | M12 | deferred | defer (status:deferred); sub-issue of #400 | — | Reopen when: the #400 ruling keeps DPA/TOM in Doc Kitty's scope and a consumer site uses tom_classification (none does at e51c060). |
| #444 | Counsel OQ-3: confirm the marks evidence, not sufficiency wording for  | Task | P3 | M10 | deferred | keep | — | Already status:deferred (21 Dec, Operator-confirmed); Reopen when: counsel answers or Operator records decision not to seek counsel. Absorbed #442/#443. P3: counsel non-blocking per ruling D1 on #400. |
| #447 | Role layout: render role and responsibilities on Role pages (ADR-0085  | Feature | P3 | M10 | deferred | defer (status:deferred); sub-issue of #400 | — | Reopen when: the #400 ruling keeps DPA/TOM in Doc Kitty's scope and a consumer site uses tom_classification (none does at e51c060). |
| #456 | Evidence index follow-ups: CI check, doc_status default, hub uncovered | Task | P3 | M10 | deferred | defer (status:deferred); sub-issue of #400 | — | Reopen when: the #400 ruling keeps DPA/TOM in Doc Kitty's scope and a consumer site uses tom_classification (none does at e51c060). |
| #457 | Confine every doc-kitty command's path arguments to the working direct | Bug | P2 | M3 | live defect | keep | — | Confinement only in src/lib/tom-annex/paths.mjs (used by src/scripts/tom-annex.mjs alone); 19 other bins in src/package.json:54-73 unconfined, incl. export-okf.mjs. Parent #355. Legacy `bug` label. P2: SonarCloud S8707 security hardening for agent-driven CLIs; local-only, not P0. |
| #458 | Diagrams: also strip sequence-diagram font keys from author %%{init}%% | Feature | P3 | M2 | live work | keep | — | src/lib/integrations/diagrams.ts:298 secure list is [...default,'fontFamily'] only (from #511). Parent #351. P3: sequence part is hardening; C4 part live but cosmetic. |
| #461 | Sub-processor catalog: a generated list page (current and past), on th | Feature | P3 | M10 | deferred | defer (status:deferred); sub-issue of #400 | — | Reopen when: the #400 ruling keeps DPA/TOM in Doc Kitty's scope and a consumer site uses tom_classification (none does at e51c060). |
| #463 | Capability request: logical navigation groups independent of directory | Feature | P2 | M4 | live work | keep | — | Claim check holds at e51c060; #493/ADR-0091 (group index in a consumer-written sidebar) eases the interim hand-written sidebar but adds no logical groups. P2: named consumer (Wayfinder) on a hand-written sidebar workaround; its addresses cannot move. |
| #466 | Decide, record and verify the published packages' visibility on GitHub | Task | P2 | M1 | live work | reprioritise | P1→P2 | Decided+recorded: docs/operations/releasing.md:75-76 (both public); cross-repo GITHUB_TOKEN install verified by #536. Left: releasing.md:86-87 'not yet verified by hand' for @open-kitty, :109-111 fork-PR 'still not verified'. P2: remaining is verification of a hedge the docs state honestly; no consumer blocked. Title 'Decide' is stale. |
| #475 | dockitty-pdf: scale the client-mode diagram wait with the diagram coun | Feature | P2 | M8 | live work | keep | — | src/scripts/dockitty-pdf.mjs:41 DEFAULT_TIMEOUT_MS = 30_000, fixed; no drawn/total message. P2: real consumer (Wayfinder) fails with defaults; --timeout workaround exists but undiscoverable. |
| #476 | A site policy for listing published drafts in hubs and site search (an | Feature | P2 | M4 | live work | keep | — | Waits on D10 ruling (open-kitty/wayfinder#134, not readable here). #434 (done-when item 4) closed completed 19 Dec, so that item is delivered; #309 folded in. P2: Wayfinder publishes 251/261 pages as draft and only ~10 are findable; Open Reach ties the MCP server to carrying page standing. |
| #477 | Rewrite relative links that leave the docs tree, or point into an excl | Feature | P2 | M4 | live work | keep | — | No `repository` option on main; relates to #150 (edit link, Readers can respond) and #483. P2: 509 hand-written pinned-main links in one consumer, unchecked by gates; workaround exists. |
| #478 | Collections: tag pages and a listing block that selects pages by tags, | Feature | P2 | M4 | live work | keep | — | Strongest consumer evidence in the set: 140/150 published Wayfinder pages carry tags and its hubs repeat the groupings by hand. Design+ADR needed; depends on #476; coordinate with #463. |
| #481 | A diagram syntax check that also covers client-mode sites, before the  | Feature | P2 | M2 | live work | keep | — | No check-diagrams bin (src/package.json:54-73; only assert-diagrams, build-mode). P2: broken diagrams ship silently on client-mode sites (142 fences in one consumer); milestone done-when names source errors before build. |
| #482 | Defined identifiers: register IDs that pages define (e.g. INV-13, D-12 | Feature | P3 | M3 | live work | keep | — | Design proposal, needs ADR; nothing on main. P3: authoring convenience; grep workaround. |
| #483 | Bundle a set of pages into one portable Markdown document | Feature | P3 | M8 | live work | keep | — | No dockitty-bundle bin; print layer (ADR-0081, src/lib/print/) reusable. P3: occasional need; scripted workaround. |
| #486 | Render an organisation's established ways of working (the activation's | Feature | P2 | M7 | deferred | keep | — | Already status:deferred; Reopen when: Charter publishes a versioned effective-set contract. Consistent with Wayfinder Keystone D1 (consumers adopt Charter's published contract). #332 closed not_planned. P2 kept: planned priority once reopened; fine to leave. |
| #506 | Carry dependency security fixes centrally so consumer sites don't each | Bug | P2 | M1 | live defect | keep | — | Evidence is stale. pnpm audit --prod at e51c060: 0 critical, 20 high, 23 moderate, 12 low. semver/css-what/katex are now moderate/low via example>astro. The highs come through the toolkit's own deps: js-yaml (via gray-matter), dompurify and es-toolkit (via the exact mermaid 11.17.1 pin, which consumers cannot float past). Refresh the body. P2: security, but not RCE any more (#515 raised the astro floor). |
| #507 | Kitty Variation doctrine and lint policy are held twice (doc-kitty doc | Task | P2 | M12 | responsibility question | keep | — | Ownership question at open-kitty/wayfinder#132; Forward Bearings D4 'one owner'. open-packs#439 remediate churn makes drift worse. P2: drift risk in shipped doctrine; Wayfinder names it. |
| #523 | A 404 page for consumer sites: no supported way without a build warnin | Feature | P3 | M1 | live work | keep | — | tests/consumption/consumption-gap.test.ts:261 still allows 'Entry docs → 404 was not found.'; no 404 page in site/ or example/ src/pages. P3: warning is upstream Starlight; built-in fallback page works. status:triage can be cleared (person's call). |
| #528 | tsc ratchet baseline is a shared hot file: a shrink fails CI and rewri | Task | P3 | M12 | live work | keep | — | src/tests/tsc-ratchet/ratchet.mjs:98 writes total; :102 fails on shrink. P3: contention only when two PRs fix type errors. |
| #531 | Optional peer @astrojs/markdown-satteri pinned at 0.4.4 while astro 7. | Bug | P2 | M1 | live defect | keep | — | #540 moved the pin out of peerDependencies to src/package.json:103-104 dockitty.optionalPeers (still 0.4.4) plus devDep :130; docs/guides/openapi-reference.md:51 still tells consumers `pnpm add --save-exact ... markdown-satteri@0.4.4`, so duplicates persist, and #540's version check now warns on any other version. P2: silent split renderer on OpenAPI sites; two downstream reports. |
| #532 | Record acceptance of mission publish-toolkit-docs-site-01MA6E4S (#510) | Task | P3 | M12 | responsibility question | close-not-planned (Operator ruling) | — | Work landed (9a17b25) and is deployed (#510); the body accepts "not needed"; blocker Core #7120 sits in a rebuilding Core and may never clear. A missing record has no operational effect (DIRECTIVE_056). |
| #533 | Clarify font licensing in the Spec Kitty theme: Falling Sky is OFL, Sw | Task | P2 | M1 | live work (narrowed) | narrow to items 1-2; sub-issue of #539 | type –→Task, –→P2, milestone set | Item 3 delivered by #538 (3e4dbd9, theming-spec-kitty-brand.md:188-213); item 4 = #539. Items 1-2 live: src/themes/spec-kitty/brand.css:20 "PROPRIETARY FONTS"; deck.css:56-57 Swansea first. Minutes of work, removes the hazard of redistributing an All Rights Reserved font before #539 lands. P2: licence hazard in a public export. |
| #535 | Let a theme declare its slide-deck styling | Feature | P2 | M1 | live work | type+priority+milestone; sequence with #539 | type –→Feature, –→P2, milestone set | Item 5 targets the theme #539 deletes: reword it, or block it on #539. P2: a consumer-visible theme capability. |
| #539 | Replace the spec-kitty-design-derived theme with an Open Kitty overlay | Task | P1 | M1 | live work | type+priority+milestone; amend scope; retitle | type –→Task, –→P1, milestone set | src/themes/spec-kitty/* still ships in the public ./themes/* export of an MIT package. @open-kitty/design 0.1.0 already holds the overlay: site/ consumes it, example/ and fixtures go neutral, themes/spec-kitty is removed (breaking export: migration note and version decision). P1: provenance/licence exposure, Operator-ruled 26 Dec. |
