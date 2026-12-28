---
work_package_id: WP04
title: Table scroll regions and stacked rows
dependencies:
- WP03
requirement_refs:
- FR-012
- FR-013
- FR-014
- NFR-001
- NFR-002
planning_base_branch: issue-562-open-door
merge_target_branch: issue-562-open-door
branch_strategy: Planning artifacts for this mission were generated on issue-562-open-door. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into issue-562-open-door unless the human explicitly redirects the landing branch.
subtasks:
- T015
- T016
- T017
- T018
- T019
history: []
agent_profile: node-norris
authoritative_surface: src/lib/rehype/
create_intent:
- src/lib/rehype/table-scroll-region.ts
- src/lib/remark/table-stack-marker.ts
- tests/a11y/tables.spec.ts
execution_mode: code_change
owned_files:
- src/lib/rehype/table-scroll-region.ts
- src/lib/remark/table-stack-marker.ts
- src/lib/integrations/markdown-pipeline.ts
- src/styles/dk-components.css
- src/styles/print.css
- src/tests/table-*.test.ts
- tests/a11y/tables.spec.ts
- docs/adr/0098-*.md
role: implementer
tags: []
tracker_refs: []
---

# Work Package Prompt: WP04 - Table scroll regions and stacked rows

Build #564 and record the opt-in syntax in ADR-0098.

Read spec.md, plan.md and research.md of this mission first; the plan section for WP04 is the approach.
