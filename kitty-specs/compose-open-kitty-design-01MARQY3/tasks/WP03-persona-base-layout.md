---
work_package_id: WP03
title: Persona as a base kind layout
dependencies:
- WP02
requirement_refs:
- FR-006
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T010
- T011
- T012
- T013
phase: Phase 2 - Contract
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/lib/manifest.ts
create_intent:
- src/tests/persona-base-kind.test.ts
- docs/changelog/unreleased/persona-base-layout.md
execution_mode: code_change
model: ''
owned_files:
- src/lib/manifest.ts
- src/styles/dk-components.css
- src/themes/spec-kitty/components/brand-components.css
- src/tests/persona-base-kind.test.ts
- docs/changelog/unreleased/persona-base-layout.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP03 – Persona as a base kind layout

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `frontend-freddy`
- **Role**: `implementer`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `src/lib/manifest.ts`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- With no theme, `kind: Persona` renders the passport layout with an `<h1>` (FR-006, US3).
- Theme overrides still win.
- In-frame chrome stays byte-identical, or any change is justified in ADR-0095.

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

### Subtask T010 – Add Persona to BASE_KIND_LAYOUTS

- In `src/lib/manifest.ts:85-91`, add `Persona: '@open-kitty/doc-toolkit/layouts/Persona.astro'` next to Hub and Specification, with the same comment style ("a theme maps it to Default.astro to opt out").
- Theme `layouts` already spread over the base kinds key by key (`manifest.ts:137-141`). Confirm a theme mapping still wins.
- The Spec Kitty theme's own `layouts.Persona` (`src/themes/spec-kitty/index.ts:131-134`) becomes redundant. Leave it; WP01 owns that file, and WP10 removes the theme.

### Subtask T011 – Move the neutral Persona rules into the global component sheet

- `.dk-eyebrow` (`brand-components.css:41`) and the `.dk-passport__field a` target-size rule (`:264`) are needed by `Persona.astro` under any theme. Move them into `src/styles/dk-components.css` (it is in `GLOBAL_COMPONENT_SHEETS`), using only `--dk-*` tokens.
- **Byte-identical check:** the move changes CSS order and content in the Spec Kitty golden `css.txt`. If the golden changes, stop. Either keep a byte-identical arrangement (for example, the global rule equals the brand rule and the brand copy is removed so the output is unchanged), or record the justified change in ADR-0095 and get it reviewed. NFR-001 permits no silent drift.

### Subtask T012 – Tests

- `src/tests/persona-base-kind.test.ts`:
  - The manifest resolves Persona to `Persona.astro` with no theme.
  - A theme mapping `Persona` to `Default.astro` wins.
  - Non-Persona kinds are unchanged.
- Add an unthemed-build assertion that a `kind: Persona` page has exactly one `<h1>`. Today it has none: `src/components/PageTitle.astro:87,100,118` suppresses it. Put it in the existing build-lane harness, or as a build-project test.
- Check `Persona.astro:82` (glob `/docs/**`) against the consumption fixture. Record the outcome.

### Subtask T013 – Changelog fragment

- `docs/changelog/unreleased/persona-base-layout.md` (`section: Changed`): Persona pages get the passport layout under every theme, and unthemed Persona pages get a title. This is a visible change for consumers without a theme.

## Test Strategy

- `pnpm --filter @open-kitty/doc-toolkit exec vitest run --project fast`
- `pnpm --filter @open-kitty/doc-toolkit typecheck` (ratchet), `pnpm lint`
- `pnpm validate:docs`, `pnpm validate:changelog`
- CI runs the `build` project. Run its relevant files locally when this WP touches build output.

## Risks & Mitigations

- Golden drift from the CSS move. See T011.
- The `/docs/**` glob breaks for consumers with a different docs root.

## Review Guidance

- The manifest diff is one entry.
- The golden diff is empty, or justified.
- The unthemed `<h1>` test fails on `main` and passes here.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
