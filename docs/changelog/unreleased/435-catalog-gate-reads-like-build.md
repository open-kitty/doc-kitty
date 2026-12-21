---
section: Fixed
---
- **`dockitty-validate-catalog` reads the bibliography and tools catalogs as the
  build does (#435).** Before, a `bibliography.yaml` or `tools.yaml` that opened
  with `---` lost every record in the gate, while the build read it, and an empty
  catalog file failed the gate as "not a list". Now the gate and the measures
  loader share one catalog reader, using the build's YAML parser: a leading
  `---`, a closing `...`, a byte order mark and CRLF line ends read the same, an
  empty or comment-only file has no records, as in the build, and a second YAML
  document fails with the line where it starts.
