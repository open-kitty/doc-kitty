---
section: Added
---
- **Tables scroll in a labelled region, and a marked table stacks on a narrow column (#564).**
  Before, a wide table scrolled inside itself, out of reach of the keyboard and
  unnamed for screen readers. Now every Markdown table sits in a focusable
  `div.dk-table-scroll` region named after its caption or the heading above it.
  A `<!-- dk-table: stack -->` comment before a descriptive table (in MDX,
  `{/* dk-table: stack */}`) shows each row as "header: value" lines on a
  column narrower than `--dk-table-stack-below` (default `40rem`, read from a
  theme's `tokens`). The table keeps its semantics. Unmarked tables and
  comparison matrices never stack. See
  [ADR-0098](docs/adr/0098-table-scroll-regions-and-stacked-rows.md).
