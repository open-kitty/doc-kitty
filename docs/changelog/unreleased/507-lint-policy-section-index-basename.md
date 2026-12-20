---
section: Changed
---

- **The Kitty structural-lint policy names `README.md` as the section index (#507).**
  Before, `doctrine/kitty-variation/assets/kitty_variation_structural_lint.config.yaml`
  did not say which file is a section's index, and `writing`'s structural lint
  assumes `index.md`. Now the policy sets `section_index_basename: README.md`,
  the option open-kitty/open-packs#439 adds to the lint. With that lint, a
  folder that holds both files keeps `README.md` and has `index.md` flagged,
  not the other way round. A lint without the option ignores the key, so its
  results do not change.
