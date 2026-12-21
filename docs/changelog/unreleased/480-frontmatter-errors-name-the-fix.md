---
section: Added
---
- **Frontmatter errors name the fix (#480).** Before, an unquoted value holding
  `: ` failed with the YAML parser's message only, and an over-long
  `description` said "must be at most 180 characters". Now
  `dockitty-validate-frontmatter` and the build's docs loader (`astro dev` and
  `astro build`) add a hint that names the key and shows the quoted form, for a
  `: ` inside a value or a leading YAML indicator; the gate warns when a value
  starting with `#` was read as a comment; and both give an over-long
  `description`'s length and the limit ("212 characters; the limit is 180"). `dockitty-new-doc` and `dockitty-scaffold` quote
  a value they write when YAML would misread it.
