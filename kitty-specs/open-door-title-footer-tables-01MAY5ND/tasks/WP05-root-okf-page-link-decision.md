---
work_package_id: WP05
title: Root OKF page link decision
dependencies:
- WP04
requirement_refs:
- FR-015
- NFR-004
planning_base_branch: issue-562-open-door
merge_target_branch: issue-562-open-door
branch_strategy: Planning artifacts for this mission were generated on issue-562-open-door. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into issue-562-open-door unless the human explicitly redirects the landing branch.
subtasks:
- T020
- T021
history: []
agent_profile: node-norris
authoritative_surface: docs/adr/
create_intent: []
execution_mode: code_change
owned_files:
- docs/adr/0099-*.md
- src/tests/page-formats.test.ts
- docs/changelog/unreleased/**
role: implementer
tags: []
tracker_refs: []
---

# Work Package Prompt: WP05 - Root OKF page link decision

Decide #565 (ADR-0099), pin it with a test, and add the changelog fragments.

Read spec.md, plan.md and research.md of this mission first; the plan section for WP05 is the approach.
