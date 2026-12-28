---
work_package_id: WP02
title: Title backdrop
dependencies:
- WP01
requirement_refs:
- FR-004
- FR-005
- FR-006
- FR-007
- FR-008
- FR-009
- FR-010
- NFR-001
- NFR-002
planning_base_branch: issue-562-open-door
merge_target_branch: issue-562-open-door
branch_strategy: Planning artifacts for this mission were generated on issue-562-open-door. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into issue-562-open-door unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
- T009
- T010
- T011
history: []
agent_profile: node-norris
authoritative_surface: src/components/PageTitle.astro
create_intent:
- src/components/TitleBackdrop.astro
- tests/a11y/title-backdrop.spec.ts
execution_mode: code_change
owned_files:
- src/components/PageTitle.astro
- src/components/TitleBackdrop.astro
- src/lib/theme.ts
- src/lib/schema.ts
- src/scripts/validate-frontmatter.mjs
- src/lib/vocabulary-core.mjs
- doctrine/kitty-variation/**
- src/styles/theme.css
- src/tests/title-backdrop*.test.ts
- tests/a11y/title-backdrop.spec.ts
- docs/adr/0097-*.md
- docs/architecture/theming.md
role: implementer
tags: []
tracker_refs: []
---

# Work Package Prompt: WP02 - Title backdrop

Build #562 per the cross-repository contract (grounding §2.10) and record ADR-0097.

Read spec.md, plan.md and research.md of this mission first; the plan section for WP02 is the approach.
