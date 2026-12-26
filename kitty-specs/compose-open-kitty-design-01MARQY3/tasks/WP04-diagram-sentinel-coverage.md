---
work_package_id: WP04
title: Diagram sentinel coverage for PlantUML and Mermaid
dependencies:
- WP02
requirement_refs:
- FR-007
- SC-003
planning_base_branch: main
merge_target_branch: main
branch_strategy: Planning artifacts for this mission were generated on main. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into main unless the human explicitly redirects the landing branch.
subtasks:
- T014
- T015
- T016
- T017
phase: Phase 2 - Contract
history:
- at: '2026-12-26T10:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/lib/remark/plantuml-meta.internal.ts
create_intent:
- src/lib/rehype/sentinel-arrowheads.ts
- src/tests/diagram-sentinel-coverage.test.ts
- docs/changelog/unreleased/diagram-sentinel-coverage.md
execution_mode: code_change
model: ''
owned_files:
- src/lib/remark/plantuml-meta.internal.ts
- src/lib/integrations/diagrams.ts
- src/lib/rehype/sentinel-arrowheads.ts
- src/tests/diagram-sentinel-coverage.test.ts
- src/tests/fixtures/diagram-coverage/**
- docs/architecture/diagrams-design.md
- docs/changelog/unreleased/diagram-sentinel-coverage.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---
# Work Package Prompt: WP04 – Diagram sentinel coverage for PlantUML and Mermaid

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile in the frontmatter, and follow its guidance before you read the rest of this prompt.

- **Profile**: `frontend-freddy`
- **Role**: `implementer`
- **Agent/tool**: `claude`

If the profile cannot be loaded, run `spec-kitty agent profile list` and pick the best match for `src/lib/remark/plantuml-meta.internal.ts`.

---

## ⚠️ IMPORTANT: Review Feedback

**If you are implementing this task, read this first.**

- **Review feedback:** look for the `review_ref` field in the event log (`spec-kitty agent tasks status`).
- **Address all feedback** before your work is complete.
- **Record progress** with `spec-kitty agent tasks add-history <WPID> --note "..."`.

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``. Give every code block a language identifier.

## Objectives & Success Criteria

- No themed diagram keeps a renderer-default colour (FR-007, NFR-003, US4).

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

### Subtask T014 – Add the PlantUML style block to the preamble

- In `injectSkinparam` / `SKINPARAM_PREAMBLE` (`plantuml-meta.internal.ts`), append a `<style>` block:
  - `element { BackGroundColor <node-fill>; LineColor <node-border>; FontColor <node-text> }`
  - `arrow { LineColor <edge>; FontColor <node-text> }`
  - `package, frame, folder, node, cloud, group, partition { BackGroundColor <cluster-fill>; LineColor <node-border>; FontColor <subgraph-title> }`
- Use the existing sentinel constants, never literals. Leave `rectangle` out of the container rule, or leaf rectangles turn cluster-fill.
- Evidence and the exact block tested are in `research/lens-persona-diagrams.md`. Re-verify it; do not copy it blindly.

### Subtask T015 – Pin the Mermaid variables and recolour the arrowheads

- In `SENTINEL_THEME_VARIABLES` (`diagrams.ts`), pin `compositeBackground` and `altBackground` to the cluster-fill sentinel.
- Mermaid hard-codes `stroke="black"` on the `stick*ArrowHead` markers in sequence diagrams. Recolour them in a small rehype pass (`src/lib/rehype/sentinel-arrowheads.ts`) next to `sentinelThemeRewrite`, to the edge token.
- Correct the comment at `diagrams.ts:168-172`, which overstates which Mermaid greys escape.

### Subtask T016 – Build-lane guard test

- `src/tests/diagram-sentinel-coverage.test.ts`, in the **build** project:
  - render class, sequence, activity, use case, component and state PlantUML samples with the CI-pinned jar (PlantUML 1.2026.9);
  - render flowchart, sequence, class and state Mermaid samples;
  - assert that every fill and stroke colour is a sentinel, `none`/`transparent`, or `var(--dk-diagram-*)` after the rewrite (NFR-003).
- Put the samples in `src/tests/fixtures/diagram-coverage/samples.ts`.
- Include one sample with an author `skinparam` override, and record how it interacts with the style block.
- Run it in CI's layout setup (Graphviz, if CI has it). The lens used smetana.

### Subtask T017 – Docs and fragment

- Update `docs/architecture/diagrams-design.md` (sentinel coverage, the arrowhead pass) and link ADR-0096.
- Add `docs/changelog/unreleased/diagram-sentinel-coverage.md` (`section: Fixed`): themed diagrams no longer show default PlantUML/Mermaid colours, and dark-mode labels keep their contrast.

## Test Strategy

- `pnpm --filter @open-kitty/doc-toolkit exec vitest run --project fast`
- `pnpm --filter @open-kitty/doc-toolkit typecheck` (ratchet), `pnpm lint`
- `pnpm validate:docs`, `pnpm validate:changelog`
- CI runs the `build` project. Run its relevant files locally when this WP touches build output.
- Run the build-project guard locally with the pinned jar.

## Risks & Mitigations

- An author's skinparams fight the style block. T016 covers it.
- The layout engine differs between CI and local runs.

## Review Guidance

- The guard fails on `main` and passes here.
- Sentinel constants are used, with no new literals.

## Progress & Status

Record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. Status is event-sourced; there are no boxes to tick.
