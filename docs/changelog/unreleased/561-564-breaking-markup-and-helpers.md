---
section: Breaking
---
- **Two image helpers are gone, and tables and footer groups gain a wrapper (#561, #563, #564).**
  `resolveColocatedKey` and `matchGlobKey`, exported from
  `components/slots/image-paths.ts`, are replaced by `lookupDocImage`, which
  reads the generated docs image table. Every Markdown table now sits inside
  `div.dk-table-scroll`, so a rule such as `.sl-markdown-content > table` or
  `p + table` no longer matches it. The footer's two link groups now sit inside
  `section.dk-machine-data`, each named by a heading with a fixed id
  (`dk-machine-data-site`, `dk-machine-data-page`), so mount
  `MachineEntryPoints` and `PageFormats` once per page.
  See [Table and footer wrappers, and the image helpers](docs/migrations/table-and-footer-wrappers.md).
