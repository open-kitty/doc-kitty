---
section: Fixed
---

- **The frontmatter check uses the sections your charter declares (#603).** Before,
  it read section types from `_meta/sections.yaml` only, so a site with `sections`
  in `_meta/charter.yaml` got no check of a page's `type` against its section. Now
  it uses the charter's sections first, as the build does. Such a site can see new
  warnings (`but path suggests`), and a page without a `type` now fails when its
  section's type is forbidden. Page templates take their type from the charter's
  sections too. Sites that use `_meta/sections.yaml` see no change.
