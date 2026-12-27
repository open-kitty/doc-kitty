# doc-kitty write phase: exact plan (NOT applied; blocked by auto mode)

All targets were re-checked at 12:10 UTC on 27 Dec and are unchanged since triage. Every write goes to `open-kitty/doc-kitty` through the REST API. Each comment ends with the Claude Code footer.

## D7: priority, type and milestone
- priority:P2 → priority:P3: #150 #262 #263 #278 #279 #280 #281 #286 #289 #319 #325 #331 #340 #345 #364 #377 #381
- #407 P2 → P1. #466 P1 → P2.
- Type: #408 Feature → Bug; #419 Task → Bug; #351 Task → Feature; #381 Feature → Task.
- #539: Task, P1, milestone #3. #533: Task, P2, milestone #3. #535: Feature, P2, milestone #3.
- Close #104 not planned. Comment: PR #534 lets a theme live in its own package, and theming.md:411-432 says the toolkit never depends on such a package. The Reopen-when condition fired (@open-kitty/design exists), but the design went the other way.
- #533: add a narrowing note at the top of the body (items 1-2 still live; item 3 delivered by #538; item 4 is #539), then make it a native sub-issue of #539.

## D2: #539
Comment recording the ruling: Doc Kitty's own site/ uses @open-kitty/design; example/ stays neutral; themes/spec-kitty is retired in the next appropriate breaking release, with a migration note; Doc Kitty stays useful without Open Kitty branding. Context: PR #542 (EUPL-1.2 relicence, "not for landing") is open.

## D3: #532
No consumer need found: the record only satisfies Mission bookkeeping, the work landed (9a17b25) and is deployed (#510), and the blocker (Core #7120) sits in a Core that is mid-rebuild. Close not planned, with that reasoning.

## D4: #381 (and a note on #377)
PDF is a supported capability: the bins dockitty-pdf, dockitty-assert-pdf and dockitty-assert-pdf-determinism ship, and docs/guides/printing-and-pdf.md is active. Comment recording the ruling: the PDF check that belongs in required CI verifies useful output (count, tagging, language, outline, determinism, as the pdf job already asserts), not a job topology. No CI change.

## D5: #507
Comment: Wayfinder is the authoritative home of the ecosystem-level Kitty Variation doctrine. Doc Kitty owns its application, implementation and user guidance, and references Wayfinder instead of keeping its own copy.

## D1: DPA/TOM
- Close as not planned, each with a reasoned comment: epic #400, #404 (shared organisation bundle), #461 (sub-processor list page), #444 (counsel question).
  - Reasoning: no Doc Kitty consumer uses tom_classification or the sub-processor catalog. Doc Kitty is general-purpose. No owner survived the wind-down.
  - No surviving requirement with another owner was found. The counsel question belongs to whoever publishes a DPA annex.
- HELD OPEN (evidence missing on whether the shipped opt-in surface stays supported): #437, #440, #441 and #456 (defects, tests and follow-ups on already-shipped measures code), and #447 (Role layout; the Role kind is general-purpose).
- Milestone #12 stays open until the Operator rules on the shipped measures and sub-processor surface: keep it (then re-home these to functional milestones), or remove it in a breaking release.

## D6: file 2 issues (no duplicates found; search covered doc_status, MCP draft, token, npmjs and GitHub Packages)
1. Feature, P2, milestone #7, native sub-issue of #352: "MCP tools return each page's doc_status (and kind)". Evidence: mcp/src/corpus/snapshot.ts:72,221 loads docStatus, but no file in mcp/src/surface returns it. Wayfinder Open Reach Step 0.
2. Feature, P2, milestone #3: "Install the toolkit and MCP server without a GitHub token". An adoptability concern; releasing.md:37-40 says installing needs a read:packages token. No implementation is predetermined. A cross-reference comment goes on #466.

## Labels (to the consistency session; no definitions changed here)
- No open issue or PR carries any process label, and no workflow or doc references one: squad:*, ready-for-squad, needs:*, from:*, taken-by-human, track:convergence, qa:hold, status:claimed, status:ready, ci:green, ci:red, severity:*. Closed issues still carry a few (from:review 4, from:squad 3, from:implementer 1, severity:minor 7, severity:major 1).
- Keep `nightly-smoke`: .github/workflows/nightly.yml and docs/operations/ci-cd.md use it. Keep `pr:pause-ci`: AGENTS.md and ci-cd.md use it.
- Proposed routing family: area:theme, area:agent-surfaces (MCP, llms.txt, API, OKF), area:pdf, area:diagrams, area:navigation, and a "design-first" marker (needs an ADR or design before a Mission).

## Labels to apply once approved (the consistency session created them at 12:25 UTC)
Issues being closed (#104, #400, #404, #444, #461, #532) get no routing label.
- design-spike: #350, #409, #463, #478
- domain:rendering: #150 #246 #264 #279 #318 #319 #320 #321 #323 #324 #325 #338 #339 #340 #343 #345 #348 #349 #371 #372 #373 #377 #381 #383 #384 #412 #427 #428 #430 #431 #432 #433 #447 #458 #463 #475 #476 #478 #483 #523 #533 #535 #539
- domain:content-pipeline: #148 #262 #263 #278 #287 #289 #303 #305 #312 #313 #322 #328 #331 #333 #334 #335 #347 #350 #351 #353 #356 #357 #360 #361 #362 #363 #364 #399 #409 #419 #420 #437 #440 #441 #456 #457 #477 #481 #482 #486 #531
- domain:agent-surfaces: #280 #281 #286 #304 #308 #310 #311 #352 #358 #408, plus the new MCP doc_status issue
- domain:ci: #276 #355 #381 #466 #506 #528
- domain:own-docs: #407 #507
- Remove status:triage from any issue that ends with nothing pending. None of the 107 carries it except #523, which keeps it if a ruling is still pending.

## Phase 2 (relayed Operator rulings, 12:42 UTC). NOT applied: blocked by auto mode
1. DPA/TOM: keep the shipped surface as an opt-in, with no new work.
   - Comment the ruling on #437, #440, #441, #447 and #456.
   - Move milestones: #440 → #5 (Authors get actionable feedback), #456 → #14 (Toolkit verification), #447 → #9 (Ways of working; the Role kind is a way-of-working artefact).
   - Close milestone #12 once it is empty.
2. Deferrals: add status:deferred, a "Reopen when:" note at the top of the body, and a comment.
   - #320, #321, #323, #324: Reopen when #150 or #319 has shipped.
   - #345, #347: Reopen when Clear Bearings G1 is released and Core publishes its mission-record contract.
3. Close #357 completed. Both retired shapes have messages (schema.ts:170, vocabulary-loader.mjs:272-295). Note the leftover: `related: - ''` still passes.
4. Native blocked_by links, from the dependencies the issue bodies state:
   - #319 ← #325
   - #331 ← #339
   - #333 ← #338
   - #334 ← #339
   - #335 ← #333
   - #150 ← #325 is NOT added: #150's body plans its own ADR and states no dependency on #325.
