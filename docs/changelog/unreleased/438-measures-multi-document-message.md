---
section: Fixed
---
- **A frontmatter-style `measures.yaml` is explained in author language
  (#438).** Before, a catalog closed with `---` failed the build and
  `pnpm validate:catalog` with the YAML library's `parseAllDocuments()` hint.
  Now both say `[dk-measures] <file>: holds more than one YAML document (a second
  one starts at line N)` and which `---` to remove.
