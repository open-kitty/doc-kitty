---
work_package_id: WP02
title: Propose the deck/Persona ADR and the diagram ADR
dependencies: []
requirement_refs:
- FR-001
- FR-004
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T006
- T007
- T008
- T009
phase: Phase 1 - Decisions
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: architect-alphonso
authoritative_surface: docs/adr/
create_intent:
- docs/adr/0094-compose-brand-themes-from-external-packages.md
- docs/adr/0095-theme-deck-styling-and-persona-base-layout.md
- docs/adr/0096-diagram-sentinel-coverage.md
execution_mode: code_change
model: ''
owned_files:
- docs/adr/0094-compose-brand-themes-from-external-packages.md
- docs/adr/0095-theme-deck-styling-and-persona-base-layout.md
- docs/adr/0096-diagram-sentinel-coverage.md
role: architect
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP02 – Propose the deck/Persona ADR and the diagram ADR

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `architect-alphonso`
- **Role**: `architect`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `docs/adr/`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- ADR-0094, ADR-0095 and ADR-0096 exist, are Proposed, and are ready for the Architect (FR-001, FR-004).
- They carry no index-row edits.

## Context & Constraints

- Spec: `kitty-specs/compose-open-kitty-design-01MARQY3/spec.md`. Plan: `plan.md` (Implementation Concern Map). Discovery: `research.md` and `research/lens-*.md`. Data model: `data-model.md`. Charter: `.kittify/charter/charter.md`.
- Constraints to honour throughout:
  - **C-001:** no brand dependency in `src/package.json`.
  - **C-002 / NFR-001:** in-frame chrome stays byte-identical. Golden fixtures are in `src/tests/fixtures/chrome/golden/`; re-capture them with `capture-baseline.mjs` and never hand-edit `stamp.json`.
  - **C-003:** ADRs are Proposed and the Architect accepts them. Add ADR files only, never the index row.
  - **C-004:** topic branches and draft PRs. The Doc Kitty & Design lander lands them.
- **Changelog:** a user-visible change adds exactly one fragment, `docs/changelog/unreleased/<issue>-<slug>.md`. Never edit `CHANGELOG.md`.
- **Escalation:** any decision, permission or guidance needed from the Operator goes through AskUserQuestion. Do not build compensating machinery for a blocker.

## Branch Strategy

- **Strategy**: {{branch_strategy}}
- **Planning base branch**: main
- **Merge target branch**: main

> finalize-tasks fills these in. Execution worktrees are allocated per computed lane from `lanes.json`.

## Subtasks & Detailed Guidance

### Subtask T006 – Finalise ADR-0094

- ADR-0094 (brand themes from external packages) is drafted on the Mission branch. Re-read it against research D1. Keep it **Proposed**.
- Do not add the "Amended by" line to ADR-0011 yet; that line is added when the Architect accepts ADR-0094.

### Subtask T007 – Write ADR-0095: theme deck styling, deck-route injection, Persona base layout

- Decision content is in research D2, D3 and D4, and in `data-model.md`:
  - the field shape `deck: {tokenCss?, customCss?}`;
  - layer-order concatenation;
  - resolution from the toolkit, then the consumer root;
  - delivery only through `virtual:doc-kitty/deck`;
  - token sheets **before** `dk-reveal-theme.css` and look sheets after it;
  - explicit DeckLayout props win, and `[]` means none;
  - a loud error for an unresolvable specifier;
  - conditional route injection, only when a Presentation page exists and the site owns no route (gherkin precedent);
  - Persona in `BASE_KIND_LAYOUTS`.
- It amends ADR-0021 (the route as a site file), extends ADR-0022, and corrects ADR-0022's claim that decks "inherit the active brand for free" (ADR-0022:85). Name the theme field so it is not confused with the deferred per-file `deck:` frontmatter (ADR-0022:66).
- Record the alternatives and why they were rejected:
  - `assets.deckCss` in the page manifest leaks into in-frame CSS and merges last-wins.
  - "Defaults only, no injection" is the fallback if injection is rejected, with SC-001 relaxed.
  - "Keep site routes and document them" makes every site name the brand's files.
- Persona consequence: unthemed Persona pages gain their `<h1>`, a visible change, so the release is a minor.
- Status is **Proposed**. Next free number: check `main` and open PRs (`pnpm validate:adr-ids`).

### Subtask T008 – Write ADR-0096: diagram sentinel coverage

- Amends ADR-0090. Evidence is in research D7 and `research/lens-persona-diagrams.md`; cite the rendered results.
- Decision:
  - a PlantUML `<style>` block in the preamble: `element`, `arrow`, and a container rule for package, frame, folder, node, cloud, group and partition;
  - Mermaid `compositeBackground` and `altBackground` pinned to cluster-fill;
  - a post-render recolour of the `stick*ArrowHead` markers;
  - a build-lane guard that asserts no non-sentinel literal colour.
- Decide, and record why, whether a `--dk-diagram-note-fill` token is warranted or notes reuse node-fill.
- Status is **Proposed**.

### Subtask T009 – Validate

- Run `pnpm validate:docs` and `pnpm validate:adr-ids`. The description must be 50–180 characters, and published docs must not link drafts.

## Test Strategy

- `pnpm validate:docs`, `pnpm validate:adr-ids`

## Risks & Mitigations

- Another PR takes 0095 or 0096 first. Renumber before opening the PR.

## Review Guidance

- Every decision traces to research evidence.
- The Status line is Proposed.
- No ADR-0011/0021/0022 file is edited.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
