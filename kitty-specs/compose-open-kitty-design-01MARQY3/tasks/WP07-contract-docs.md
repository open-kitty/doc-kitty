---
work_package_id: WP07
title: Theme contract and consumer docs
dependencies:
- WP03
- WP04
- WP05
- WP06
requirement_refs:
- FR-011
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T028
- T029
- T030
phase: Phase 3 - Docs
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: scribe-sally
authoritative_surface: docs/
create_intent: []
execution_mode: code_change
model: ''
owned_files:
- docs/architecture/theming.md
- docs/guides/consumer-setup.md
role: documentarian
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP07 – Theme contract and consumer docs

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `scribe-sally`
- **Role**: `documentarian`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `docs/`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- The docs describe the landed contract (FR-011).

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

### Subtask T028 – Update theming.md

- Document `deck`, the Persona base layout and the external-package composition rule (ADR-0094/0095), building on the section "A theme in its own package". Remove the text that reads ADR-0011's "derived, not imported" as binding.

### Subtask T029 – Update consumer-setup.md

- The deck route section (`consumer-setup.md:493-528`) becomes optional, or its wording follows the ADR-0095 outcome.
- Show the composed-theme setup: install the brand package in the site and set `theme:`.
- Bump nothing here: the release step owns the version pins.

### Subtask T030 – Validate

- Run `pnpm validate:docs`. Published pages link no drafts.

## Test Strategy

- `pnpm validate:docs`

## Risks & Mitigations

- Docs drift from the code if an earlier WP changes after review. Write this WP last.

## Review Guidance

- Every documented field exists in `theme.ts`.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
