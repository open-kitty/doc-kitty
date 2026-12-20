# Operation Forward Bearings: doc-kitty and open-kitty/.github (2026-12-20)

This is a research note, not a decision and not an implementation. It recommends the few most consequential next steps for `open-kitty/doc-kitty` and `open-kitty/.github`: what to build, preserve, qualify or retire next.

- **Commissioned by:** the Custodian Lab dispatcher session (dispatcher Op `01MA96N88CATPBWYS4QZTM3R8W`).
- **Governed as:** Op `01MA96SW1F1S3Q3BNV8NQGWQF5` (`spec-kitty dispatch --profile architect-alphonso`, Spec Kitty CLI 4.0.0rc9), on branch `ops/forward-bearings-dockitty`.
- **Baselines:**
  - doc-kitty `main` at `b6dbf0b` (0.8.4);
  - Wayfinder `main` at `01ab24c`, plus draft #97 fetched as a ref;
  - `.github` at `a2ba79b`;
  - `open-kitty.github.io` at `c79ee7b`;
  - open-packs procedures at `89c55035`.

Nothing was changed on GitHub: no issues, labels, milestones, comments or PRs. The only writes are this file and the Op record, both on the ops branch.

## How this was produced

| Lens (profile) | Scope |
|---|---|
| researcher-robbie | Wayfinder's intent for doc-kitty and `.github`: README, open-decisions, ADRs, the Clear Bearings records, the evolutionary-bridge research, the 19 Dec dispositions and ADR-0011, and draft #97 |
| analyst-annie | The Clear Bearings traces (the 19 Dec closures, intake #514, branch `claude/doc-kitty-triage`), PRs #505/#508/#509/#513 and #510–#512, the #489 corpus pin, and the open-issue inventory |
| architect-alphonso | The product surface, the consumer journeys, architectural discrepancies, retirement candidates and the capabilities to preserve |
| randy-reducer (opposed lens) | Argued each draft recommendation down to KEEP, SHRINK, DEFER or DROP. Its verdicts are folded in below. |
| Lead (this session) | Reviewed `.github` and the org site; verified each load-bearing claim (the pin, the release objects, the workflow triggers, the vite lock, the ADR-index runs); ran a stranded-work audit across all 98 remote branches |

## Findings that shape everything else

1. **Wayfinder says little about doc-kitty, and that is intended.**
   - The Architect's ruling of 12 Dec: Doc Kitty is a general-purpose documentation toolkit. Organisations document their ways of working with it "without requiring Spec Kitty". Sources: wayfinder `docs/plans/open-decisions.md:988-991` and `architect-rulings-2026-12-12-afternoon-sheet-and-e7-journeys.md:150`.
   - Clear Bearings issued no doc-kitty disposition.
   - Draft #97 (Open Reach) owns the doc-kitty-mcp and plugin questions, and rules that none of them gates 4.0.0.
   - So doc-kitty's 4.0.0 relevance is narrow: (a) it stays standalone-coherent; (b) its doctrine hand-off reads correctly against the released Charter packs contract.
2. **The Clear Bearings record for doc-kitty is incomplete.**
   - Its closures cite Op `01MA793Z97V0SDJEF0SF8ZHRC3` and a "G1" report. Neither is in doc-kitty, and Wayfinder holds only the commission and the register changelog.
   - #345 is held "pending G1", so it points at a document nobody can find.
   - `claude/doc-kitty-triage` is an earlier 12 Dec triage, not Clear Bearings. Its overlap pairs and its open decisions D2 (the "charter" term), D6 (#463 groups) and D8 (ADR gates) were never ruled on.
3. **doc-kitty already has real external consumers.**
   - The org site (`open-kitty/open-kitty.github.io`) builds daily with the published toolkit at 0.8.3. It installs with `GITHUB_TOKEN` and `packages: read` and never switched to its PAT fallback.
   - Wayfinder also pins 0.8.3.
   - Yet doc-kitty's README still says that route "has not been verified yet".
4. **No other approved work is stranded.**
   - Commit-ahead counts mean nothing here, because missions land by squash, so I checked by content. Every mission with lane branches has its signature artefacts and issues on `main`, or closed as completed: TOM annex, TOM classification, operating-model templates, sidebar cap, paged hub plus locale alternates, packs reader, and PDF (#380, #392).
   - The only stranded work is what #511 (diagrams) and #512 (sub-processor catalog) recover.
   - What remains is about 95 stale remote branches.

## Recommendations: open-kitty/doc-kitty

### DK-1. Land the recovered work on its merits, and separate the charter amendment from #510

- **Need:**
  - Three PRs are green and unreviewed: #510, #511 and #512.
  - #511 and #512 recover work that was approved weeks ago against an older `main`. Core's lane consolidation stranded it.
  - #510 (207 files) publishes doc-kitty's own docs at `/doc-kitty/` and moves the example to `/doc-kitty/example/` with no redirects. It also amends `.kittify/charter/charter.md` and `interview/answers.yaml`. That is a governance change carried inside a feature PR.
- **Intended outcome:**
  - #511 and #512 get a fresh review against today's `main`; an approval given weeks ago does not stand in for one.
  - #510's charter amendment becomes its own Operator decision, and the broken inbound example links are a deliberate choice.
  - Afterwards, the merged `kitty/*` lane and mission branches and the superseded `-clean` and recovery branches are listed for the Operator to delete.
- **Rationale:** recovering approved work is the cheapest value available. But the charter states the project's purpose, so an amendment to it should not travel unnoticed with 200 files of feature work.
- **Evidence:**
  - PR bodies #510–#512;
  - `gh api compare` over 98 branches (by content: only #369/#370 and #403 are stranded);
  - #511's body on the "local main" that was never pushed.
- **Related:**
  - #299, #501 and #266 (#510);
  - #369 and #370 (#511), with #386 already closed by Clear Bearings although #511 says it stays open;
  - #403 and ADR-0086 (#512), with FR-017 deferred to #461;
  - the MCP fixture re-mint noted on #452, which comes due after #510.
- **If deferred:** the recovered branches drift further from `main` and re-review costs more. #369/#370 stay broken. Nothing outside the repo breaks.
- **Mode:** qualification (review), then retirement (branches).
- **Timing:** immediate.

### DK-2. Fix consumers' exposure to the vite remote-code-execution advisory centrally (#506)

- **Need:**
  - Every consumer resolves `vite` itself through the toolkit's `astro` peer (`src/package.json:98`, `astro >=7.2.10 <8`).
  - doc-kitty's own lock resolves `vite@8.3.4`, which is in the critical advisory's range (`>=8.3.0 <8.3.7`), and has no override.
  - spec-kitty already carries four separate pnpm overrides for these dependencies.
- **Intended outcome:** the toolkit states a patched floor, either through a peer floor or a maintained override set documented in `consumer-setup.md`. Consumers then inherit security fixes rather than each discovering them.
- **Rationale:** the toolkit's peer contract decides each consumer's dependency exposure. That makes it the one place to solve this, which is also what "general-purpose and independently useful" asks of the toolkit.
- **Evidence:** #506; `pnpm-lock.yaml` (`vite@8.3.4`, `vite@5.4.21`); the exact `@astrojs/markdown-satteri` 0.4.4 peer pin, which spec-kitty reports as an unmet peer.
- **Related:** none upstream. A peer-floor bump can wait for an astro release whose vite range excludes the affected versions; the documented override is the interim route.
- **If deferred:** every consumer stays exposed to a critical advisory, or patches it differently. The exposure is limited to a dev server bound to the network, but the label is "critical".
- **Mode:** implementation (small).
- **Timing:** immediate.
- *Opposed lens:* not challenged; it was raised after its pass. I keep it because the lock evidence is direct.

### DK-3. Qualify the one 4.0.0-relevant link, the doctrine hand-off to Charter and open-packs, and decide who owns it (#507)

- **Need:**
  - The doctrine in `doctrine/kitty-variation/` is generated in doc-kitty and copied by open-packs into its `writing` pack (open-packs#368 copies from the `v0.8.4` tag). Nothing checks the two copies for drift (#507).
  - Qualification against Charter's `contract-packs-v0.1.0-rc.3` is a manual, documented step (`doctrine/README.md`, AGENTS.md). The schemas are already vendored (`src/lib/packs/contract/contract.lock.json`), and rc.3 is Charter's newest tag, so the vendored copy is current.
  - The packs-reader corpus pin, `src/tests/fixtures/packs-corpus/open-packs.pin.json` at `0be738ac` (22 Nov), predates the Kitty Variation fold into `writing`. So #489's "reads as verified under rc.3" is proven only against a November corpus.
- **Intended outcome:**
  - The Operator, with open-packs, names one owner of the Kitty Variation doctrine and one direction of copying.
  - The next doc-kitty release records a Charter-tool qualification result.
  - An investigation shows whether today's `writing` pack differs in any shape the reader consumes. Only if it does: bump the pin, and consider automating the schema check.
- **Rationale:** this is doc-kitty's only contact with "qualified integration with the released Charter service". Two copies of a governance artefact with no drift check is the liability that remains. The pin's age by itself is a proxy (DIRECTIVE_056).
- **Evidence:** #507, #489, #503 (a styleguide the reader accepted but Charter refused), #505, #508; `ci.yml:114`; open-packs clone (the pin is older than its last 200 commits).
- **Related:** open-packs#368 and open-packs#254; spec-kitty-charter contract-packs tags; Wayfinder research D7 (the convention pack), which has no ruling.
- **If deferred:** the doctrine diverges silently between the two repositories, and a Charter-refused shape can ship again, as it did with #503.
- **Mode:** investigation, then qualification.
- **Timing:** immediate for the ownership decision; the automation is subsequent and only if the investigation justifies it.
- *Opposed lens:* "SHRINK: no CI prerequisite by implication." Accepted.

### DK-4. Make the published facts true: the release object, the install claim and the old organisation's links

- **Need:**
  - Tag `v0.8.4` exists, but there is no GitHub Release object for it; the latest Release is v0.8.3.
  - The README calls the `GITHUB_TOKEN` install route "not verified yet", while two consumers use it daily.
  - Live links still name `spec-kitty/doc-kitty` and the `spec-kitty.github.io` origin (#502), including in the MCP quickstart and the contract lock.
  - #466, the P1 package-visibility issue, is narrowed. What remains: the MCP package's visibility, which belongs to Open Reach; the "not verified" line; and installs from fork PRs.
- **Intended outcome:**
  - A v0.8.4 Release exists.
  - The README cites the org site's workflow runs as evidence, or keeps the caveat if those runs show otherwise.
  - #502's links are fixed, and #466 is closed or re-scoped to the fork-PR case.
- **Rationale:** consumer trust rests on these statements, and today they are false, at almost no cost to correct.
- **Evidence:** `gh api releases` (v0.8.3 latest); README.md:47-55; open-kitty.github.io `.github/workflows/site.yml:20-24, 77`; #502; #466.
- **If deferred:** new adopters read wrong statements and follow dead links. Tools that pin by version are unaffected.
- **Mode:** qualification.
- **Timing:** immediate, and small.
- *Opposed lens:* SHRINK. I dropped the 0.7→0.8 migration guide, because both known consumers are already on `@open-kitty`. I also dropped widening the consumption test's PR triggers, because `release.yml:108-112` already gates publication on the clean-room consumption run. Add `mcp/**` to those paths only when MCP publication resumes.

### DK-5. Keep the later concerns parked explicitly, and settle the decision records that mislead readers

- **Need:**
  - MCP publication (#408, draft #499), plugin delivery and the Missions/Ops portal (#345 and #347–#349) are later concerns, or held. None of them is parked explicitly: #499 is a live draft, and #345 is P1 "pending G1".
  - Shipped code sits behind Proposed ADRs 0084, 0089, 0090 and 0091, and ADR-0081 is still `doc_status: draft`. ADR-0092 is one day old and is left alone.
  - Since 0.8.0 closed there is no open milestone, so 125 open issues, including former 0.8.0 items such as #265 (P1), have no release home.
- **Intended outcome:**
  - #499 and #345 carry an explicit "parked until Open Reach / Architect ruling" state.
  - The shipped ADRs are accepted, or amended to match what shipped.
  - The Operator decides whether doc-kitty plans by milestone at all, and re-homes the orphaned items or says plainly that it does not.
- **Rationale:** parking explicitly stops a later session from reviving work that #97 owns. Decision records are an authority path (charter context: `docs/adr/`), so their status must match reality.
- **Evidence:** wayfinder `pr97:docs/research/operation-open-reach-2026-12/README.md` (§§2, 3, 7, F-2, F-5, F-10, Q-1); `mcp/package.json` (`@spec-kitty/doc-kitty-mcp`, `0.0.0`, `private: true`); the ADR frontmatter; `gh api milestones`.
- **If deferred:** an MCP or portal revival duplicates #97, and readers trust Proposed ADRs as if they were open.
- **Mode:** retirement (of ambiguity) and qualification (of the ADRs).
- **Timing:** the decision records are subsequent; MCP and portals are deliberately deferred.

**Deliberately not recommended (opposed lens: DROP or DEFER):**
- refreshing the roadmap, which is stale since 2026-10;
- the journeys placeholder;
- the 36 dated `docs/changelog/20*.md` journal entries;
- the `agents/` pointer directory;
- the generated `kitty-variation-convert` procedure for the retired skill;
- doc-kitty's own tree using the deprecated `_meta/vocabulary.yaml` and `sections.yaml`;
- folding `research/` into `docs/architecture/research/`.

These are tidiness with no consumer benefit. Do them only when the files are touched anyway. The convert procedure is the one with a small external effect, because it ships to open-packs. Fold it into DK-3.

**#514 (intake from Core's Clear Bearings, nightly link crawl):** the toolkit already ships `dockitty-assert-no-broken-links`, `dockitty-check-links` and a nightly lychee run for its own site. What remains is at most a documented recipe for consumers. No new capability is needed.

## Recommendations: open-kitty/.github

`.github` has no workflows, no CI and no reusable actions; Wayfinder's Clean Sweep research also found no reusable workflows anywhere. It holds the organisation's README, profile, foundation pages, assets and `ecosystem.yaml`. The org site pulls all of it in at build time (`open-kitty.github.io` `scripts/assemble.mjs`, `site.yml`). Wayfinder states no intent for it. Draft #97 treats the org site and `ecosystem.yaml` as the discovery entry point and asks who owns it (Q-5).

### GH-1. No substantial intervention needed; keep `ecosystem.yaml` validated where it is consumed

- **Need:** one weak signal. A malformed `ecosystem.yaml` merged to `.github` is caught only by the org site's next build, which runs daily, on push or by hand.
- **Intended outcome:** none now. The site's build already validates every entry and names the failing one.
- **Rationale (opposed lens: DEFER):** `.github` has had six owner-authored PRs, ever. The worst case is one failed daily build and a trivial revert. A first CI surface in that repo is oversized for that risk.
- **Evidence:** `.github` history (`a2ba79b` and earlier); the org site README, "Add a repository to the ecosystem page".
- **If deferred:** an occasional red site build.
- **Mode:** none.
- **Timing:** deliberately deferred. Revisit if non-owners start contributing.

### GH-2. Don't create shared or reusable workflows speculatively; let #97 Q-5 settle who owns the entry point

- **Need:** the commission assumed `.github` holds shared workflows, but it holds none.
  - doc-kitty's candidates (the ADR-index bot, link and Lighthouse checks) are each used by one repository.
  - The ADR-index admin blocker that Clean Sweep recorded (Actions not allowed to create PRs) appears resolved: the `adr-index.yml` run on 2026-12-19 succeeded, after failures on 12, 13 and 16 Dec.
- **Intended outcome:** extract a workflow only when a second repository needs it. Whether the entry point belongs to the organisation or to the Spec Kitty aggregator is the Architect's call in #97, and #97's Step 1 adds `llms.txt` and an adoption page generated from `ecosystem.yaml`. That would make `ecosystem.yaml` a contract with more than one consumer; give it a schema at that point, not before.
- **Related:** wayfinder #97 (Q-5, Step 1).
- **Mode:** none for now; investigation belongs inside Open Reach.
- **Timing:** deliberately deferred.

## Capabilities and guarantees to preserve

| Capability or guarantee | Classification |
|---|---|
| Standalone use without Spec Kitty (Architect ruling of 12 Dec) | Stays; it is the governing constraint on everything above |
| Vocabulary single source (`src/lib/vocabulary-core.mjs` + `vocabulary-single-source.test.ts`) | Stays |
| Generated doctrine with drift gate (`pnpm generate:doctrine`, `doctrine-kitty-variation.test.ts`) | Stays, but needs qualification: one owner and a drift check between the copies (DK-3) |
| Packs reader against the Charter contract (vendored rc.3 schemas, corpus fixture) | Stays, but needs qualification: re-prove against a current corpus if the shapes changed (DK-3) |
| Clean-room consumption test of the packed tarball, a release gate in `release.yml` | Stays. Add `mcp/**` to its paths when MCP publication resumes. |
| Changelog fragments plus the release roll-up (ADR-0072) | Stays. The dated `docs/changelog/20*` journal can disappear when it is next touched. |
| ADR index automation (post-merge bot plus `validate:adr-ids`) | Stays. Moves to a reusable workflow in `.github` only if a second repository needs it. |
| Link integrity (build-time `check-links` and `assert-no-broken-links`, nightly lychee) | Stays. It also answers most of #514. |
| Redirect coverage (`url-baseline.txt`) | Stays. #510's move of the example without redirects must be a conscious exception to it. |
| a11y, visual and PDF determinism lanes | Stays, but the implementation should change when it next causes pain (heavy, Playwright container) |
| Native skills plus `dockitty-skills` (ADR-0092) | Stays. Plugin packaging moves to Open Reach (#97 Step 3). |
| doc-kitty-mcp (ADR-0073 accepted; code, tests, docs) | Stays, but needs qualification and adaptation under Open Reach: the `@open-kitty` scope, `doc_status`/`kind` in responses (#97 F-2), and its 2026-11-01 fixture with the dead origin is replaced by a generated one |
| `.kittify/charter/` as doc-kitty's local charter | Stays for now. Wayfinder ADR-0007 retires the concept for consumers (#332 → #486); the "charter" term clash (D2) is unruled. |
| Org site assembly from `.github` content | Stays, in the org site repository, not in `.github` |

## Cross-repository dependencies

- **Wayfinder #97 (Open Reach):** MCP publication, scope and install channel (#408, #499, the MCP part of #466); plugin delivery; drafts on machine surfaces (Q-1, Doc Kitty's draft-exclusion rule); who owns the org entry point (Q-5).
- **Wayfinder ADR-0011 (Proposed):** its four responsibilities place doc-kitty-mcp as "service operation". Accepting it is the Architect's act.
- **open-packs:** the `writing` pack's copy of the doctrine (#368), the corpus pin, open-packs#254 (the remainder of #365), and #507's ownership.
- **spec-kitty-charter:** `contract-packs` tags. rc.3 is the newest and the vendored copy is current. A final 0.1.0 would trigger re-vendoring.
- **spec-kitty (Core):**
  - the lane-consolidation defect that stranded #369/#370 and #403. I did not check whether Core tracks it.
  - #366 (Events docs drift) and #368 (core pin and `kind`) were "moved to the owning repo", but nobody checked that they are tracked there.
  - Core's docs site is a toolkit consumer carrying the overrides that #506 is about.
- **open-kitty.github.io:** the consumer of `.github` and the evidence for DK-4. It is still on 0.8.3.

## Questions for the Architect (or the Operator, where marked)

1. Where is the Clear Bearings G1 report and Op `01MA793Z…` record, and does #345's hold still stand? If it does, should the Missions/Ops portal move to the repository that owns the state, as Wayfinder's research suggests (Part G, not ruled)?
2. Is "Doc Kitty is not an ecosystem component in Wayfinder's logical architecture" a ruling? Today only a research page holds it.
3. Who owns the Kitty Variation doctrine, doc-kitty or open-packs `writing`, and is the convention pack (D7) intended? This blocks #507.
4. *(Operator)* May a charter amendment travel inside a feature PR (#510), or must it be a separate decision?
5. Are the 12 Dec triage decisions D2 (the "charter" term in `_meta/charter.yaml`), D6 (#463 navigation groups) and D8 (ADR gates for #325, #281, #373 and #311) still open, or retired?
6. Should machine surfaces carry drafts with their standing (#97 Q-1)? Doc Kitty's rule decides this for every consumer.
7. *(Operator)* Does doc-kitty plan by milestone, now that no milestone is open?

## Limitations and independence

- **Evidence limits:**
  - Shallow clones (doc-kitty about 50 commits, open-packs 200). Squash merges make commit ancestry useless, so the stranded-work audit relies on signature artefacts and issue states, not a full content diff of each lane.
  - I did not read Actions run histories in other repositories, so the claim that `GITHUB_TOKEN` works for the org site rests on its unchanged workflow, not on run logs.
  - `gh api` on Wayfinder PRs was refused; #97 was read from its fetched ref, so its state and draft flag are unconfirmed.
  - No toolkit tests ran: there is no `node_modules`, and none were installed. Only `.github/scripts/*.test.mjs` ran, 23 of 23 passing.
  - Branch protection and required checks were not visible.
  - I did not check whether Core and open-packs track #366, #368 and the consolidation defect.
- **Independence:**
  - All five lenses are the same model in one session, with profiles chosen by me. The three discovery agents got neutral briefs.
  - The opposed lens received my draft and evidence, so it is anchored on my framing. It did correct three factual claims: #510 edits the charter; the consumption test gates releases; ADR-0092 is too new. It cut three proposals.
  - DK-2 was added after the opposed pass and was not challenged.
  - I was not involved in Clear Bearings or the 12 Dec triage, so I am independent of those, but I relied on their written traces.
- **Outside the Op:**
  - attaching `open-kitty/.github` with push access, used only to read its issue list through the API;
  - read-only clones of Wayfinder, `.github`, open-packs and `open-kitty.github.io`.

  Everything else ran within Op `01MA96SW1F1S3Q3BNV8NQGWQF5`.
