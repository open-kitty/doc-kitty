---
work_package_id: WP06
title: Conditional deck-route injection
dependencies:
- WP05
requirement_refs:
- FR-004
- SC-001
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T024
- T025
- T026
- T027
phase: Phase 2 - Contract
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/lib/deck-route.ts
create_intent:
- src/lib/deck-route.ts
- src/tests/deck-route-injection.test.ts
- docs/changelog/unreleased/535-deck-route-injection.md
execution_mode: code_change
model: ''
owned_files:
- src/lib/deck-route.ts
- src/tests/deck-route-injection.test.ts
- docs/changelog/unreleased/535-deck-route-injection.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP06 – Conditional deck-route injection

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `frontend-freddy`
- **Role**: `implementer`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `src/lib/deck-route.ts`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- A site with Presentation pages and no route of its own gets themed decks (SC-001).
- A site with its own route is untouched.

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

### Subtask T024 – Gate on the Architect's decision

- Implement this only if ADR-0095's injection decision is Accepted, or the Operator says to proceed. If it is rejected, mark this WP abandoned and note that SC-001 is relaxed.

### Subtask T025 – Inject the route conditionally

- `src/lib/deck-route.ts`: at `astro:config:setup`, call `injectRoute('/presentations/[...slug]', <toolkit deck page>)` only when:
  - a `kind: Presentation` page exists under `presentations/`; and
  - the site has no `src/pages/presentations/[...slug].astro` of its own.
- Follow gherkin's "leave an existing file alone" precedent (`gherkin.ts:109-112,171-184`) and the print route's pattern (`print-route.ts:138-149`).
- Wire it from `config.ts`. That is an out-of-map one-liner, recorded with its rationale: WP05 owns `config.ts`.

### Subtask T026 – Tests

- `src/tests/deck-route-injection.test.ts`:
  - no Presentation page → no route;
  - a Presentation page and no site route → injected;
  - a site route → not injected, and the site route works (collision test).
- The chrome goldens are unchanged, because the golden fixture has no decks.

### Subtask T027 – Fragment

- Add `docs/changelog/unreleased/535-deck-route-injection.md` (`section: Added`): a site with decks no longer needs its own deck route.

## Test Strategy

- `pnpm --filter @open-kitty/doc-toolkit exec vitest run --project fast`
- `pnpm --filter @open-kitty/doc-toolkit typecheck` (ratchet), `pnpm lint`
- `pnpm validate:docs`, `pnpm validate:changelog`
- CI runs the `build` project. Run its relevant files locally when this WP touches build output.

## Risks & Mitigations

- An always-on injection would pull DeckLayout's sheets into every build. Keep it conditional.

## Review Guidance

- The collision test passes.
- No change for sites without decks.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
