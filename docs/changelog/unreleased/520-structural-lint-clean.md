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
  `research/*-research.md`).
