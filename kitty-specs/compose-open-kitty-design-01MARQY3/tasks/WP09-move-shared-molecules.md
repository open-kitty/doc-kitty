---
work_package_id: WP09
title: Move ReferenceItem and RelatedCard into core components
dependencies: []
requirement_refs:
- FR-010
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T035
- T036
- T037
phase: Phase 4 - Composition
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/components/molecules/
create_intent:
- src/components/molecules/ReferenceItem.astro
- src/components/molecules/RelatedCard.astro
execution_mode: code_change
model: ''
owned_files:
- src/components/molecules/ReferenceItem.astro
- src/components/molecules/RelatedCard.astro
- src/components/slots/OnThisPage.astro
- src/components/slots/ExternalReferences.astro
- src/components/slots/Related.astro
- src/themes/spec-kitty/components/molecules/ReferenceItem.astro
- src/themes/spec-kitty/components/molecules/RelatedCard.astro
role: implementer
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP09 – Move ReferenceItem and RelatedCard into core components

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `frontend-freddy`
- **Role**: `implementer`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `src/components/molecules/`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- No core file imports from `src/themes/spec-kitty/`. This is a prerequisite for WP10.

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

### Subtask T035 – Move the two molecules

- Core slots import brand files: `OnThisPage.astro:51-52`, `ExternalReferences.astro:25` and `Related.astro:22`. Move `ReferenceItem.astro` and `RelatedCard.astro` (and anything they import) to `src/components/molecules/`.
- Remove the theme copies. Update the theme's internal imports, if any, as an out-of-map edit with its rationale.

### Subtask T036 – Byte-identical check

- This is a neutral refactor: the chrome goldens and `assert-chrome-artifacts.mjs` must be unchanged (NFR-001). Astro scoped-style hashes can change with the file path. If they do, stop and decide with the reviewer.

### Subtask T037 – Tests

- Run the fast project and the chrome baseline. No fragment is needed: nothing is user-visible.

## Test Strategy

- `pnpm --filter @open-kitty/doc-toolkit exec vitest run --project fast`
- `pnpm --filter @open-kitty/doc-toolkit typecheck` (ratchet), `pnpm lint`
- `pnpm validate:docs`, `pnpm validate:changelog`
- CI runs the `build` project. Run its relevant files locally when this WP touches build output.

## Risks & Mitigations

- Astro scope hashes are derived from file paths, which can change the golden HTML class names.

## Review Guidance

- `grep -rn themes/spec-kitty src/components` is empty.
- The goldens are unchanged, or the change is justified.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
