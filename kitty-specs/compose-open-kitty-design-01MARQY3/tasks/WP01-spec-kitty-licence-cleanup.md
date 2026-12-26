---
work_package_id: WP01
title: Spec Kitty theme licence cleanup (#533)
dependencies: []
requirement_refs:
- FR-008
- SC-002
- SC-004
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
phase: Phase 1 - Cleanup
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/themes/spec-kitty/
create_intent:
- src/themes/spec-kitty/assets/README.md
- docs/changelog/unreleased/533-spec-kitty-font-licences.md
execution_mode: code_change
model: ''
owned_files:
- src/themes/spec-kitty/brand.css
- src/themes/spec-kitty/deck.css
- src/themes/spec-kitty/index.ts
- src/themes/spec-kitty/assets/README.md
- tests/consumption/consumer-fixture/src/theme/index.ts
- src/tests/fixtures/chrome/golden/css.txt
- src/tests/fixtures/chrome/golden/stamp.json
- docs/architecture/theming-spec-kitty-brand.md
- docs/changelog/unreleased/533-spec-kitty-font-licences.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP01 – Spec Kitty theme licence cleanup (#533)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `frontend-freddy`
- **Role**: `implementer`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `src/themes/spec-kitty/`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- No font stack names Swansea, and the licence comment states Falling Sky's OFL-1.1 correctly (FR-008, SC-004).
- The marks' provenance is recorded without overstating it.
- The golden chrome changes only for the Swansea removal (NFR-001).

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

### Subtask T001 – Correct the licence comments

- `src/themes/spec-kitty/brand.css:20-26` calls Falling Sky and Swansea "PROPRIETARY FONTS". Rewrite it:
  - Falling Sky is **SIL OFL-1.1**: a derivative of Adobe Source Sans Pro by Cannot Into Space Fonts, 2015.
  - Swansea (Roger White, 1993) is **All Rights Reserved**. It is not referenced and must not be self-hosted.
- Apply the same correction to the wording at `src/themes/spec-kitty/index.ts:65,111`.
- The licence evidence is in doc-kitty#533 ("Background: what the font licences actually are"). Cite the issue; do not restate legal conclusions beyond it.

### Subtask T002 – Drop Swansea from every font stack

- Remove `"Swansea"` from `--dk-font-sans` and `--dk-font-display` in `src/themes/spec-kitty/index.ts:64,66,67`, in `deck.css:56-57,205`, and in `tests/consumption/consumer-fixture/src/theme/index.ts:69`.
- Keep the remaining fallbacks in the same order, so the stack falls through to Falling Sky and then to the generic families.
- `docs/architecture/theming-spec-kitty-brand.md:96-108`: update the token table and the prose. Say why Swansea was removed and link #533.
- Verify with `grep -rn Swansea --exclude-dir=node_modules --exclude-dir=kitty-specs --exclude=CHANGELOG.md --exclude-dir=dist --exclude-dir=.dk-test-chrome .`. Only the brand.css licence comment may still name the font.

### Subtask T003 – Re-capture the golden css.txt

- The golden `src/tests/fixtures/chrome/golden/css.txt` lists `"Swansea"` twice on line 2, and `stamp.json` holds its sha256.
- Re-capture it with the fixture's `capture-baseline.mjs` (find it next to the chrome fixture harness). Never hand-edit `stamp.json`.
- The diff must touch **only** the Swansea entries (NFR-001). Any other change in `css.txt`, `page.html` or `sidebar.html` is a regression. Stop and investigate.

### Subtask T004 – Record the marks' provenance

- Create `src/themes/spec-kitty/assets/README.md` that lists each file (`logo.svg`, `favicon.svg`, `social-card.svg`, `social-card.png`) with:
  - its source, from the in-file "Self-authored" comments (`favicon.svg:2-3`, `logo.svg:2-7`, `social-card.svg:2-5`);
  - the PNG's derivation;
  - the permission basis.
- **Do not assert a licence or permission that is not evidenced.** Self-authorship of the drawing is not permission to use the Spec Kitty name and mark. Write "permission basis: not recorded; held by the Operator (doc-kitty#533, research Q3)".
- Ask the Operator through AskUserQuestion whether a basis can be stated. Record the answer, or record that it is still open.
- The theme is retired after WP08 (Operator decision, 26 Dec), so the record only has to last until then.

### Subtask T005 – Changelog fragment

- Add `docs/changelog/unreleased/533-spec-kitty-font-licences.md` (`section: Fixed`) in the Before/Now form: the licence comment is corrected, Swansea is dropped from the stacks, and the marks' provenance is recorded.

## Test Strategy

- `pnpm --filter @open-kitty/doc-toolkit exec vitest run --project fast`
- `pnpm --filter @open-kitty/doc-toolkit typecheck` (ratchet), `pnpm lint`
- `pnpm validate:docs`, `pnpm validate:changelog`
- CI runs the `build` project. Run its relevant files locally when this WP touches build output.
- `chrome-baseline.test.ts` passes on the re-captured golden.

## Risks & Mitigations

- `css.txt` changes beyond Swansea mean the re-capture picked up unrelated drift. Rebase on `main` and re-capture.
- The provenance wording overstates permission. Keep it to evidence.

## Review Guidance

- Diff `css.txt`: only the Swansea tokens change.
- The assets README does not claim a licence for the Spec Kitty name.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
