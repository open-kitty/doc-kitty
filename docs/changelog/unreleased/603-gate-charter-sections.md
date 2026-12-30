---
section: Fixed
---

- **The frontmatter check uses the sections your charter declares (#603).** Before,
  it ignored `sections` in `_meta/charter.yaml`. It compared a page's `type` with
  `_meta/sections.yaml` or, without that file, with the built-in types of standard
  folders such as `guides`, and did not check other sections. Now it uses the
  charter's sections first, as the build does. Such a site can see different
  warnings (`but path suggests`), and a page without a `type` now fails when its
  section's type is forbidden. Page templates take their type from the charter's
  sections too. Sites that use `_meta/sections.yaml` see no change.
