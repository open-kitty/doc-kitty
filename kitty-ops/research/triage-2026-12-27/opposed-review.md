# Opposed review: doc-kitty triage (squad merged.tsv vs first pass)

Baseline: `/home/user/doc-kitty` at e51c060. READ-ONLY. Repos open-kitty/wayfinder, open-kitty/spec-kitty and open-kitty/open-kitty-design return 403 to `gh api` from this session, so wayfinder#133/#134, spec-kitty#7120 and open-kitty-design#9 could not be read. The local Wayfinder clone was searched instead.

## 1. Closes

| Issue | Proposal | Verdict | Evidence |
|---|---|---|---|
| #104 | close-not-planned (superseded) | UPHOLD, fix the citation | Positive evidence: PR #534 / 30e5778 "let a theme live in its own package"; `docs/architecture/theming.md:411-432` ("The toolkit never depends on such a package"). The Reopen-when has arguably fired (design packages now exist under open-kitty as `@open-kitty/design`), but the delivered direction is the inverse: the brand ships a theme overlay that the consumer passes in, and Doc Kitty adopts nothing. So the issue is superseded, not ready to reopen. The squad's "#533/#534" mis-cites: #533 is the open font-licence issue, and #534 is the delivery. The close comment should say that the trigger fired and the design went the other way. |
| #533 | close into #539 (squad); narrow and make it a sub-issue of #539 (first pass) | AMEND: take the first pass's route | Item 3 is delivered: 3e4dbd9 (#538) adds "Provenance and self-containment" at `docs/architecture/theming-spec-kitty-brand.md:188-213`. Item 4 is #539. Items 1-2 are still live: `src/themes/spec-kitty/brand.css:20` "PROPRIETARY FONTS"; `deck.css:56-57` and `theming-spec-kitty-brand.md:96-97` put "Swansea" first in the stacks. #539 needs an ADR plus a migration before scope 3 wipes these. Items 1-2 take minutes and remove a live hazard: a consumer who self-hosts Swansea redistributes an All Rights Reserved font. Narrow #533 to items 1-2 as a sub-issue of #539 (P2) and close it when they land. Close it now only if #539's body gains items 1-2 explicitly. |
| #357 | conditional close-completed | UPHOLD | Retired Doc Kitty shapes found on main both carry messages: the sha256 stamp (`src/lib/schema.ts:170`, `retiredStampProblem`) and the legacy `_meta/vocabulary.yaml` (one-shot deprecation notice, `src/lib/vocabulary-loader.mjs:272-295`). I found no third retired shape. One residue: `related: - ''` passes the shape check (`validate-frontmatter.mjs:170-173`, bare `z.string()`). Name that in the close comment, or let check-links own it. |
| #381 | make `pdf` a required need of ci-ok, then close | UPHOLD the condition. AMEND type to Task and priority to P3 (first pass) | `ci.yml:708`: the needs list excludes `pdf` (job at :655). All 6 sub-issues are closed. Main CI is green for e51c060, 3e4dbd9, c6131bd, dfba79f and e8fb6e8. What remains is a workflow edit plus `.github/scripts/ci-ok-decision.mjs` and its test. That is a Task with no consumer impact. ADR-0081 (l.192-193) leaves the green-record period to the maintainers, so the close trigger is a ruling, not a measurement. |
| #532 | squad keep plus ruling; first pass close-not-planned | AMEND: recommend close-not-planned, as the first pass does | The work landed (9a17b25) and is deployed (#510). The body's own Done-when accepts "the Operator rules ... it is not needed". spec-kitty#7120 is Core's and Core is mid-rebuild, so the blocker may never clear. A missing acceptance record has no operational effect (DIRECTIVE_056). The Operator still has to rule. |

## 2. Priorities

| Issue | Proposal | Verdict | Evidence |
|---|---|---|---|
| #262 | P2 to P3 | UPHOLD | Size S. The body says "may already work" and "shim: none needed". Core is a live consumer (now open-kitty/spec-kitty), but the issue blocks nothing. |
| #263 | P2 to P3 | UPHOLD | Core needs no shim (it generates one definitions.yaml). The silently ignored `imports:` key is a latent wrong-result, so keep the "warn on unknown keys" bullet in scope. |
| #279, #280 | P3 | UPHOLD | Provenance is the brain-to-dockitty exporter. Wayfinder retired the Brain Kitty product line on 25 Dec (`wayfinder/docs/architecture/system-context.md:132-136`). |
| #340, #377 | P3 | UPHOLD | The headline capabilities are shipped (#426/#459; #462/#484). What is left is polish. |
| #345 | P3 plus defer | UPHOLD | Held by G1. `src/lib/missions/` is absent. Core is rebuilding its record formats. |
| #364 | P2 to P3 | UPHOLD | Every ecosystem site is on 0.9.1, which removes the "pins an older toolkit" driver. `--check-ids` already ships (#471). |
| #407 | P2 to P1 | UPHOLD | `docs/plans/roadmap.md` is `doc_status: active` and published. It says "Status (2026-09-19) ... cut at 0.1.0" and still advertises portals that Forward Bearings says should wait. That is a false published fact under D3. |
| #466 | P1 to P2 | UPHOLD | Visibility is decided and recorded (`docs/operations/releasing.md:75-76`). Cross-repo install was verified by #536 (8000a6c). Only the fork-PR hedge is left. |
| #478 | P2 to P3 | REJECT: keep P2 (first pass) | The body has the strongest consumer evidence in the set. In Wayfinder, 140 of 150 published pages carry `tags`, and its hubs and sidebar repeat those groupings by hand (`issues/478.md:15`). Wayfinder is the reference ecosystem site, and the milestone's Done-when says "without hand-written workarounds". Sequencing after #476 is a reason to order the work, not to lower its priority. |
| #539 | Task P1 | UPHOLD the priority. AMEND the scope | See section 6. P1 is right: the MIT package's public `./themes/*` export (`src/package.json:48`) ships material transcribed from a Spec Kitty Inc. brand guide without a licence. |
| #535 | Feature P2 | UPHOLD | It is a generic extension of the theme contract and fits a neutral toolkit. Decks get no `customCss` (`src/lib/config.ts`). Proposal item 5 ("move the Spec Kitty theme's deck.css") must be reworded once #539 removes that theme. |
| #533 | Task P2 | UPHOLD if it is narrowed (above) | |

Rows where the two passes disagree:

| Issue | Squad / first pass | Better supported | Why |
|---|---|---|---|
| #150 | P2 / P3 | First pass (P3) | Starlight's own EditLink already renders through the Footer carrier (`src/components/Footer.astro:6`), so a workaround exists. No consumer is asking. |
| #319, #325 | P2 / P3 | First pass (P3) | No consumer is asking. #325 only gates #150 and #319, so it cannot outrank them. |
| #278 | P2 / P3 | First pass (P3), weakly | Generic and small, but its only evidence is the retired brain export. |
| #281, #286 | P2 / P3 | First pass (P3) | The largest ecosystem corpus is Wayfinder, at about 734 .md files, well short of the "few thousand" threshold. Deferring #281 on "an ecosystem site exceeds a few thousand pages" is observable. |
| #289 | P2 / P3 | First pass (P3) | The reference site patterns.sddevelopment.be is a Hugo site, not a Doc Kitty consumer. |
| #331 | P2 / P3 | First pass (P3), or raise #339 | #331 depends on #339, which is P3. A P2 issue behind a P3 prerequisite is incoherent. |
| #408 | P2 / P3 | Squad (P2) | Open Reach names Doc Kitty's MCP server as the one recommended server, so its published protocol claim (`mcp/README.md:18-23`) matters now. Forward Bearings' "MCP waits" covers expansion beyond that, not correctness. |

## 3. Retypes

| Issue | Proposal | Verdict | Evidence |
|---|---|---|---|
| #408 | Feature to Bug | UPHOLD the defect. AMEND: prefer close-completed plus a fresh Bug | Positive evidence of delivery: 54bb48e/2d69236 (#499/#530); `src/lib/routes/llms-txt.ts:152` has the launch line; `releasing.md:76` records the package as public. The remaining defect is not covered by any test: the tests negotiate only `LATEST_PROTOCOL_VERSION` (`mcp/tests/surface/harness.ts:58`). Closing records the delivery against the PRs that reference #408. |
| #419 | Task to Bug | UPHOLD | `src/lib/packs/read.mjs:388` computes the id. The checks at :457-475 compare only kind and hash. :507 takes the manifest's `e.id`. Wrong ids still verify, which is a silent wrong result. Note for Keystone D1: id derivation should follow Charter's published contract. |
| #351 | Task (squad) / Feature (first pass) | First pass (Feature) | Its 18 children are Features, apart from Bug #295. |
| #355 | Task / Feature | Squad (Task) | A repo-health grouping whose children are Bugs and Tasks. |
| #381 | Feature / Task | First pass (Task) | What is left is a CI toggle. |

## 4. Deferrals

| Issue | Proposal | Verdict | Trigger observable? |
|---|---|---|---|
| #320, #321, #323 | defer until #150/#319 ship | UPHOLD | Yes (a release ships them). |
| #324 | defer | UPHOLD | Partly: "a non-GitHub consumer asks" needs an issue filed. Say so in the trigger. |
| #345, #347 | defer on G1 | UPHOLD | Yes (wayfinder#133 closes with a ruling). The Events repo for #347 is open-kitty/spec-kitty-events, not the retired org. |
| #404 | defer on wayfinder#134 | UPHOLD | Yes. |
| #437, #440, #441, #447, #456, #461 | first pass: defer on wayfinder#134 | UPHOLD, with one change | No consumer site uses `tom_classification`: `git grep` finds it only in doc-kitty's own ADRs and architecture pages, and it is absent from Wayfinder's docs except one research quote. #437 is self-described as "unreachable in a build" and #440 as "a nit", so freezing them costs nothing. Make them sub-issues of #400 so the ruling carries them. #437 sits under "Authors get actionable feedback", which hides the link. |
| #400 | first pass: decide | UPHOLD as an Operator question. Do not presume the answer | Wayfinder is silent: no DPA/GDPR/TOM text outside one research quote. Open Kitty runs no hosted processor service, so the plausible driver was commercial. I found no positive evidence of a Spec Kitty Inc. origin. 11 of the 19 children are already shipped, so "freeze the rest" is more realistic than "remove". |

## 5. Gaps and spot checks

Security:
- **#457 (P2 Bug): UPHOLD P2.** The threat is a local CLI with agent-supplied paths, not remote exposure, so it is not P0.
- **#303 (P3): UPHOLD.** The issue is still present: `readCacheVerified` uses `readFileSync` without `lstat` (`src/lib/openapi/cache.mjs:124-127`), and `materialise.mjs:478` / `bundle.mjs:425` still render from the source path. Exploiting it needs write access to node_modules.
- **#506: AMEND the scope. The live evidence is stale.** `pnpm audit --prod` at e51c060 finds 20 high, 23 moderate and 12 low, with 0 critical. The narrowed list (semver, css-what, katex) is now moderate/low and reaches only through `example>astro`. The highs come through the toolkit's own `dependencies`:
  - `src>gray-matter>js-yaml`: CPU DoS, fixed in 3.15.2/4.3.2.
  - `src>@beoe/rehype-mermaid>mermaid-isomorphic>mermaid>dompurify`: below 3.5.0.
  - `src>...>mermaid>es-toolkit`: template injection, below 1.53.1.

  `mermaid` is an exact pin (`11.17.1`, `src/package.json:118`), so consumers cannot float past it. That is #506's "central fix" argument in its strongest form. P2 stays: the inputs are author-controlled at build time.

Spot checks of "keep" rows against main. All are still live: #246, #276, #304, #305, #310, #311, #312, #399, #409, #427, #433, #523, #528, #531. Evidence:
- #276: `deploy.yml:29-31`.
- #311: `agent-index.ts:274-276`.
- #312: `config.ts:442`.
- #427: `route-shaping.ts:591-599`.
- #528: `ratchet.mjs:98-102`.
- #523: e7a9b72 only defers it.
- #531: the `0.4.4` pin now lives in `dockitty.optionalPeers` (3c31e77), and the lockfile still holds both 0.4.4 and 0.4.10.

None of these is delivered or superseded.

## 6. Milestone for #533 / #535 / #539

Verdict: REJECT the first pass's new milestone "Open Kitty theme with clean provenance". A Doc Kitty milestone whose goal is an Open Kitty theme contradicts the neutrality ruling. The work is one-time cleanup plus one generic contract feature, which does not justify a milestone.

- **#535 → "Consumer sites build safely and quietly"**: a theme passed as one `theme:` option should reach decks without a site-owned route, which matches "configuration ... keep the toolkit's own behaviour".
- **#539 and #533 → the same milestone**: consumers of the public `./themes/*` export must install it without licence hazards.
- **Part of #539 belongs to open-kitty/design.** The 25 Dec comment on #533 says `@open-kitty/design` 0.1.0 already holds "a Doc Kitty overlay through the published theme contract". Scope 2 ("implement the overlay from open-kitty-design") would therefore duplicate it inside the toolkit. AMEND #539:
  - The ADR amends ADR-0011 to say the toolkit ships no brand theme.
  - `site/` consumes `@open-kitty/design` as an ordinary consumer. `theming.md:432` binds the toolkit, not the site workspace.
  - `example/` and the fixtures move to the neutral default.
  - `themes/spec-kitty` is removed, with a migration note. This is a breaking change to the export.
  - Retitle the issue accordingly.

## New findings

1. **Open Reach Step 0 has no issue.** The MCP corpus loads `docStatus` (`mcp/src/corpus/snapshot.ts:72,221`), but no tool returns it: `tools.ts:78-81,163-166` emit only id, title, description, keywords, links and uri. Wayfinder's single concrete Doc Kitty recommendation, "carries each page's standing", is therefore unmet and untracked. File a child of #352 ("MCP tools return doc_status and kind"), P1 or P2, milestone "Agents retrieve faithfully". The squad raised this only as a question.
2. **The tokenless-install precondition cannot be met on GitHub Packages.** It needs a token even for public packages. The squad flagged it under #466. It should be a filed issue paired with finding 1, since both gate the same Wayfinder recommendation.
3. **#506's narrowed scope is stale** (section 5). Refresh it to the toolkit's own direct-dependency advisories (js-yaml via gray-matter; dompurify and es-toolkit via the exact `mermaid` pin) before work starts.
4. **#361 (P2) carries the same moving-format risk as #345.** It renders Core's CLI dump while Core is rebuilding. Consider P3, or block it on Core publishing the dump schema (Keystone D1), which the squad already asks.
5. **The #104 evidence mis-cites #533 as a delivery** (it is the open font issue). Use PR #534 / 30e5778.
6. **#535 item 5 targets the theme #539 deletes.** Sequence the two issues, or reword item 5.
