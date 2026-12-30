---
section: Added
---

- **A site can add its own frontmatter fields (#578).** Before,
  `docKittyDocsSchema()` took no arguments, and a site with an extra field had to
  rebuild the schema from `docKittyFields`. Now
  `docKittyDocsSchema({ extend: { team: z.string().optional() } })` adds it.
  Redefining one of the convention's fields stops the build and names it. See
  [Consumer setup](docs/guides/consumer-setup.md).
