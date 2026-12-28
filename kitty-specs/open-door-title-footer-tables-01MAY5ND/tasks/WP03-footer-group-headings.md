---
work_package_id: WP03
title: Footer group headings
dependencies:
- WP02
requirement_refs:
- FR-011
- NFR-001
- NFR-003
planning_base_branch: issue-562-open-door
merge_target_branch: issue-562-open-door
branch_strategy: Planning artifacts for this mission were generated on issue-562-open-door. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into issue-562-open-door unless the human explicitly redirects the landing branch.
subtasks:
- T012
- T013
- T014
history: []
agent_profile: node-norris
authoritative_surface: src/components/Footer.astro
create_intent: []
execution_mode: code_change
owned_files:
- src/components/Footer.astro
- src/lib/chrome-options.ts
- src/tests/chrome-options.test.ts
- src/tests/footer-links-build.test.ts
- tests/a11y/footer-links.spec.ts
- src/tests/fixtures/chrome/golden/**
role: implementer
tags: []
tracker_refs: []
---

# Work Package Prompt: WP03 - Footer group headings

Build #563: visible headings, section.dk-machine-data, footer.pageFormats.label.

Read spec.md, plan.md and research.md of this mission first; the plan section for WP03 is the approach.
