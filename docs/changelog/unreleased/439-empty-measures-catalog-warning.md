---
section: Added
---
- **An empty consumer `measures.yaml` is a warning (#439).** Before, an empty,
  `---`-only or comment-only `docs/_meta/measures.yaml` silently replaced the 17
  shipped measures with none, and pages then failed on unknown ids with no word
  about the cause. Now the build and `pnpm validate:catalog` warn that the file
  has no records and replaces the shipped default; the gate prints the warning
  before the problems it causes. The warning does not fail either.
