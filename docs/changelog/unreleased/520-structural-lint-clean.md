---
section: Changed
---

- **The Kitty structural lint leaves changelog fragments out, and this repository's `docs/` passes it (#520).**
  Before, the lint required page frontmatter on `docs/changelog/unreleased/`,
  which holds entries, not pages, and the docs gates already skip it. Now the
  Kitty lint policy excludes the folder as well. This repository's own docs
  were also brought in line: the operations runbooks moved from `docs/ops/` to
  the registered `docs/operations/` section, and the architecture pages that
  shared a file name with their feature cards were renamed (`*-design.md`,
  `research/*-research.md`). Their old URLs on the toolkit docs site, live
  since #501, are not redirected and now return 404 (as ADR-0093 chose for the
  example's old URLs): `/doc-kitty/ops/ci-cd/` and `/doc-kitty/ops/releasing/`,
  and the ten renamed `architecture/` and `architecture/research/` pages.
