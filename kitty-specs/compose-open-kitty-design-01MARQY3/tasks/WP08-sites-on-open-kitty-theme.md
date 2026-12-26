---
work_package_id: WP08
title: Doc Kitty's own sites on openKittyTheme (blocked)
dependencies:
- WP07
requirement_refs:
- FR-009
- SC-005
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T031
- T032
- T033
- T034
phase: Phase 4 - Composition
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: site/
create_intent:
- site/.npmrc
- example/.npmrc
execution_mode: code_change
model: ''
owned_files:
- site/package.json
- site/astro.config.mjs
- site/.npmrc
- example/package.json
- example/astro.config.mjs
- example/.npmrc
- pnpm-lock.yaml
role: implementer
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP08 – Doc Kitty's own sites on openKittyTheme (blocked)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `frontend-freddy`
- **Role**: `implementer`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `site/`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- Both sites run on `openKittyTheme`, and the toolkit is unchanged (FR-009, SC-005).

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

### Subtask T031 – Check that it is unblocked

- This needs all of:
  - `@open-kitty/design` published to GitHub Packages (the Operator's call);
  - a toolkit release carrying WP03–WP06 (0.10.0), tagged by the Operator;
  - open-kitty-design raising its peer floor and using `deck` and the dropped `faviconForDocKitty()`.
- If any is missing, stop and report it.

### Subtask T032 – Supply-chain check

- Record the DIRECTIVE_051 / `supply-chain-install-safety` result for adding `@open-kitty/design`: the exact version, integrity, publisher scope and install scripts.

### Subtask T033 – Switch both sites

- Add `@open-kitty/design` to `site/package.json` and `example/package.json` only. Never add it to `src/package.json` (C-001).
- Map the `@open-kitty` scope in each site's `.npmrc`.
- CI needs `packages: read` with `NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`, verified from another repository in PR #536. The CI file is out of map: record it, or split it into its own PR.
- Set `theme: openKittyTheme` in both `astro.config.mjs` files. Remove the example deck route if WP06 landed.

### Subtask T034 – Verify

- Both sites build. Decks and Persona pages are themed. The a11y checks pass. The consumption test still passes without the brand package (NFR-004).

## Test Strategy

- `pnpm --filter @open-kitty/doc-toolkit exec vitest run --project fast`
- `pnpm --filter @open-kitty/doc-toolkit typecheck` (ratchet), `pnpm lint`
- `pnpm validate:docs`, `pnpm validate:changelog`
- CI runs the `build` project. Run its relevant files locally when this WP touches build output.
- `pnpm build`, `pnpm build:site`

## Risks & Mitigations

- The registry token in CI. See #536.
- Visual re-baselines.

## Review Guidance

- `src/package.json` is untouched.
- The lockfile adds only the brand package.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
