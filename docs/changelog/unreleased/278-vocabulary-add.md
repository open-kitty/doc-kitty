---
section: Added
---

- **A charter can declare its own page types and kinds (#278).** Before, the
  frontmatter gate warned on every page whose `type` or `kind` was not a canonical
  one, and a site could not tell it that the term was meant. Now
  `vocabulary.types.add` and `vocabulary.kinds.add` list a site's own terms. A
  `type` that a registered section declares is also accepted for the pages in that
  section, so an existing site can see fewer warnings. See
  [ADR-0102](docs/adr/0102-charter-adds-types-and-kinds.md).
