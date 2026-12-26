---
work_package_id: WP10
title: Retire the Spec Kitty theme (blocked)
dependencies:
- WP08
- WP09
requirement_refs:
- FR-010
- SC-005
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T038
- T039
- T040
- T041
phase: Phase 4 - Composition
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/themes/
create_intent:
- docs/migrations/0.10-retire-spec-kitty-theme.md
- docs/changelog/unreleased/533-retire-spec-kitty-theme.md
execution_mode: code_change
model: ''
owned_files:
- src/themes/spec-kitty/tokens.css
- src/themes/spec-kitty/components/atoms/**
- src/themes/spec-kitty/components/organisms/**
- src/themes/spec-kitty/components/molecules/FieldRow.astro
- src/package.json
- docs/migrations/0.10-retire-spec-kitty-theme.md
- docs/changelog/unreleased/533-retire-spec-kitty-theme.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP10 – Retire the Spec Kitty theme (blocked)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `frontend-freddy`
- **Role**: `implementer`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `src/themes/`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- The toolkit ships only the neutral default (FR-010).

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

### Subtask T038 – Check that it is unblocked

- WP08 has landed (both sites on `openKittyTheme`) and WP09 has landed. The Operator decided on 26 Dec: retire after item 7.

### Subtask T039 – Remove the theme and its export

- Delete `src/themes/spec-kitty/` (files owned by WP01, WP03 and WP09 are deleted here as recorded out-of-map edits, sequenced after them) and the `./themes/*` export plus the `themes` files entry in `src/package.json`.
- Re-baseline the chrome golden on the neutral default or a test-only theme. Move the fixture to it first, in its own commit, so the diff is reviewable.

### Subtask T040 – Update the dependents

- Inventory: `research.md` D6 and `research/lens-opposed.md` §5. It covers:
  - `assert-chrome-artifacts.mjs`;
  - the unit tests `image-paths`, `theme-favicon`, `print-tokens` and `diagram-label-contrast`;
  - the fixtures `header-theme`, `consumer-sidebar`, `consumer-fixture`, `charter-cleanroom` and `a11y/markua`;
  - the guides `theme-header`, `consumer-setup` and `theming-spec-kitty-brand`.
- ADR-0024, ADR-0025 and ADR-0043 are immutable: supersede them, do not edit them.

### Subtask T041 – Migration guide and fragment

- Add `docs/migrations/0.10-retire-spec-kitty-theme.md`, which says what replaces the theme (`@open-kitty/design`'s `openKittyTheme`, or the neutral default) and how to switch.
- Add `docs/changelog/unreleased/533-retire-spec-kitty-theme.md` (`section: Removed`). This is a breaking change, so it ships in a minor release.

## Test Strategy

- `pnpm --filter @open-kitty/doc-toolkit exec vitest run --project fast`
- `pnpm --filter @open-kitty/doc-toolkit typecheck` (ratchet), `pnpm lint`
- `pnpm validate:docs`, `pnpm validate:changelog`
- CI runs the `build` project. Run its relevant files locally when this WP touches build output.
- The consumption test, with no brand package installed.

## Risks & Mitigations

- The blast radius is large. Keep each step in its own commit.

## Review Guidance

- `grep -rn spec-kitty src/` lists only historical comments.
- The migration guide is linked from the changelog.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
