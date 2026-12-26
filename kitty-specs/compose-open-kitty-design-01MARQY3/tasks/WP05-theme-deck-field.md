---
work_package_id: WP05
title: Theme deck field, deck virtual module and DeckLayout defaults (#535)
dependencies:
- WP01
- WP02
requirement_refs:
- FR-002
- FR-003
- FR-005
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T018
- T019
- T020
- T021
- T022
- T023
phase: Phase 2 - Contract
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/lib/deck-manifest.ts
create_intent:
- src/lib/specifier-resolve.ts
- src/lib/deck-manifest.ts
- src/tests/theme-deck-field.test.ts
- docs/changelog/unreleased/535-theme-deck-styling.md
execution_mode: code_change
model: ''
owned_files:
- src/lib/theme.ts
- src/lib/favicon.ts
- src/lib/specifier-resolve.ts
- src/lib/deck-manifest.ts
- src/lib/config.ts
- src/layouts/DeckLayout.astro
- example/src/pages/presentations/**
- src/tests/theme-deck-field.test.ts
- docs/changelog/unreleased/535-theme-deck-styling.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP05 – Theme deck field, deck virtual module and DeckLayout defaults (#535)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `frontend-freddy`
- **Role**: `implementer`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `src/lib/deck-manifest.ts`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- A theme's deck styling reaches decks with no site file naming the brand (FR-002, FR-003, FR-005, US2).
- In-frame bytes are unchanged (NFR-001, NFR-002).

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

### Subtask T018 – Spike: `?url` CSS from a generated virtual module, in dev and build

- Before anything else, prove that a virtual module emitting `import h from "/abs/x.css?url"` yields a working href in both `astro build` and `astro dev` (Vite 8.4). Research Q1 left dev untested.
- If dev fails, stop and ask the Operator through AskUserQuestion. Do not build a compensating mechanism.

### Subtask T019 – Extend the contract and the merge

- `DocKittyTheme.deck?: { tokenCss?: string[]; customCss?: string[] }` and `ResolvedTheme.deck` (`data-model.md`). Concatenate in layer order in `mergeLayers`, like `customCss` (`theme.ts:423`).
- Extract the favicon resolver (`favicon.ts:70-94`: the toolkit first, then `config.root`) into `src/lib/specifier-resolve.ts`, and use it from both places. The favicon behaviour stays as it is.
- An unresolvable deck specifier throws at config time with `themeOwner(layer)` and the specifier.

### Subtask T020 – Create `virtual:doc-kitty/deck`

- `src/lib/deck-manifest.ts` registers a Vite virtual module that exports `deckTokenHrefs` and `deckThemeHrefs` from the resolved absolute paths. Also link the generated token sheet (`virtual:doc-kitty/theme.css?url`), so decks get the brand's tokens. That retires `deck.css`'s font re-declaration (`deck.css:26-35`).
- **Never** import it from in-frame code, `customCss`, `GLOBAL_COMPONENT_SHEETS` or `virtual:doc-kitty/manifest` (NFR-002). Extend `assert-chrome-artifacts.mjs` with a check for that, an out-of-map edit recorded with its rationale.

### Subtask T021 – Make DeckLayout use the theme's lists

- `DeckLayout.astro:104-118`: when `tokenCss` or `deckThemeCss` is passed, use it as given, with `[]` meaning none. When it is absent, use the theme's lists. Change the prop default from `[]` to `undefined`.
- Link order: the theme's token sheets **before** `dk-reveal-theme.css`, and its look sheets after it (FR-003).

### Subtask T022 – Move the Spec Kitty deck onto the field

- In `src/themes/spec-kitty/index.ts`, add `deck: { tokenCss: ['@open-kitty/doc-toolkit/themes/spec-kitty/tokens.css'], customCss: ['@open-kitty/doc-toolkit/themes/spec-kitty/deck.css'] }`. This is an out-of-map edit: WP01 owns the file. Record the rationale and rebase after WP01.
- Strip the theme imports from `example/src/pages/presentations/[...slug].astro`. Its decks must render exactly as before. Compare the built deck HTML and CSS before and after.

### Subtask T023 – Tests and fragment

- `src/tests/theme-deck-field.test.ts` covers:
  - the merge order across layers;
  - resolution from the consumer root only, using #534's control-case pattern;
  - the loud error;
  - DeckLayout precedence, including `[]`.
- Run the chrome goldens: they must be unchanged.
- Add `docs/changelog/unreleased/535-theme-deck-styling.md` (`section: Added`).

## Test Strategy

- `pnpm --filter @open-kitty/doc-toolkit exec vitest run --project fast`
- `pnpm --filter @open-kitty/doc-toolkit typecheck` (ratchet), `pnpm lint`
- `pnpm validate:docs`, `pnpm validate:changelog`
- CI runs the `build` project. Run its relevant files locally when this WP touches build output.
- Build the example site and diff the deck output.

## Risks & Mitigations

- The dev-mode `?url` spike fails. Escalate.
- Token-sheet order versus `dk-reveal-theme.css`'s `prefers-color-scheme` `:root`.

## Review Guidance

- The goldens are unchanged.
- The deck HTML link order is correct.
- The example route names no theme file.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
