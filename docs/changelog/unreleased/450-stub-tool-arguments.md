---
section: Changed
---
- **`dockitty-new-doc` and `dockitty-scaffold` read their arguments one way
  (#450).** Before, an unknown flag was silently ignored, or its value became
  scaffold's base folder; `--preset=…` and `--sections=…` were refused; and
  `--section` could swallow the slug after it. Now both tools share one parser:
  `--flag=value` equals `--flag value`, and an unknown flag, an empty value or a
  second positional argument exits 2 and writes nothing. `new-doc` also refuses
  a page that is not a Hub under a section-index file name (such as
  `--template role operating-model/roles/README`), and a template page's `type`
  follows the site's vocabulary override as the frontmatter gate resolves it.
