---
section: Fixed
---
- **`scaffold --preset operating-model` writes a section index for every folder
  it fills (#451).** Before, `operating-model/roles/`, `operations/` and
  `operations/runbooks/` had no landing page in a site built from the preset, and
  the default tree's `operations/runbooks/incident.md` sat beside the preset's
  `incident-response.md`. Now the preset writes those three indexes (an existing
  one is skipped), and the default tree's incident runbook is
  `operations/runbooks/incident-response.md`, so a tree holds one.
