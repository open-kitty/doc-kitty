---
section: Changed
---
- **The footer's two link groups have visible headings (#563).** Before, the
  site's machine-readable links and the page's data links were named only for
  screen readers. Now each group starts with a small heading,
  `.dk-machine-data__heading`, which is also its accessible name, and both sit
  in `section.dk-machine-data`. The names are unchanged: "Machine-readable" and
  "This page as data". `footer.pageFormats.label` renames the second, next to
  the existing `footer.machineEntryPoints.label`. Links, conditions and
  `rel="alternate"` are unchanged.
