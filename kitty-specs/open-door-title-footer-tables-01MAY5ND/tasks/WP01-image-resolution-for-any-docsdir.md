---
work_package_id: WP01
title: Image resolution for any docsDir
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
planning_base_branch: issue-562-open-door
merge_target_branch: issue-562-open-door
branch_strategy: Planning artifacts for this mission were generated on issue-562-open-door. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into issue-562-open-door unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/components/slots/
create_intent:
- src/lib/doc-images.ts
execution_mode: code_change
owned_files:
- src/components/slots/**
- src/layouts/Persona.astro
- src/lib/doc-images.ts
- src/lib/manifest.ts
- src/tests/doc-images*.test.ts
- src/tests/image-paths.test.ts
- src/tests/fixtures/chrome/harness.mjs
role: implementer
tags: []
tracker_refs: []
---

# Work Package Prompt: WP01 - Image resolution for any docsDir

Fix #561: one generated image table replaces the three literal /docs/** globs. Red first with docs at docs, ../docs and .build/docs.

Read spec.md, plan.md and research.md of this mission first; the plan section for WP01 is the approach.
