---
section: Fixed
---
- **`dockitty-validate-catalog` reads the bibliography and tools catalogs as the
  build does (#435).** Before, a `bibliography.yaml` or `tools.yaml` that opened
  with `---` lost every record in the gate, while the build read it, and an empty
  catalog file failed the gate as "not a list". Now the gate and the measures
  loader share one catalog reader. For the bibliography and tools catalogs it
  parses exactly as the build's `file()` loader does: a leading `---`, a closing
  `...` and CRLF line ends read the same, an empty or comment-only file has no
  records, and a second YAML document fails with the line where it starts.
  Where the build cannot load a catalog, the gate now fails it too: a byte
  order mark in front of a plain list, a file holding only `---`, and an `id`
  that YAML reads as a date (quote it).
