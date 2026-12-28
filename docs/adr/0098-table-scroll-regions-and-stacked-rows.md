---
title: "ADR-0098: Every table scrolls in a labelled region; marked ones stack on a narrow column"
description: Each Markdown table sits in a focusable, named scroll region. An HTML-comment marker opts one descriptive table into stacked rows below a column width.
doc_status: active
updated: 2026-12-28T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0053-reading-width
  - adr/0097-optional-title-backdrop
  - architecture/theming
  - guides/authoring
---

# ADR-0098: Every table scrolls in a labelled region; marked ones stack on a narrow column

## Status

Accepted (2026-12-28). It implements the Operator's ruling D4 of
28 December 2026 in Operation Open Door: stacked mobile tables are in scope
now, as an opt-in per table, with native table semantics kept (#564).
Accepted by the Architect, given first-hand in the Custodian Lab lander's session
(`session_01E5wJU8tSDcj5XFeug4UgvZ`) on 28 December 2026, as the pull request
landed ("Accept all three").

## Context

Starlight makes a Markdown `<table>` `display: block; overflow: auto`, so a wide
table scrolls inside itself. That scroll cannot be reached with the keyboard
unless the table takes focus, and it has no name, so a screen reader user does
not know there is more to the right. ADR-0053 keeps one content column for all
content, and rejected a wide-table token, so tables have to work inside that
column.

On a phone, a table with long cells is either a sideways scroll or a column of
words too narrow to read. For a *descriptive* table, one row per item with a
few attributes (a field reference, say), the row reads better as a short list:
"Field: `title`", "Required: yes", "Meaning: …". For a *comparison matrix*,
read across rows and down columns, stacking destroys the comparison. Only the
author knows which a table is, so stacking cannot be automatic.

## Decision

1. **A scroll region for every table.** A rehype pass wraps each Markdown
   table, in `.md` and `.mdx`, in:

   ```html
   <div class="dk-table-scroll" role="region" tabindex="0" aria-label="…">
   ```

   The name is the table's `<caption>`, else `Table: <the nearest heading
   before it>`, numbered when one heading has several tables
   (`Table 2: <heading>`), else `Table: <the page title>`, numbered the same
   way, else `Table <n>` in page order. A heading written as raw HTML is not
   seen by the pass, and a print document that joins pages can repeat a name. Inside the region
   the table is `display: table` again, so its semantics never depend on
   `display: block`. The region shows a focus ring, scrolls with the arrow
   keys, and prints unclipped. Slide decks are left alone.
2. **The opt-in.** An HTML comment on the line before a table stacks it:

   ```markdown
   <!-- dk-table: stack -->
   | Field | Required | Meaning |
   ```

   In MDX, where HTML comments are not allowed, the same words go in an
   expression comment: `{/* dk-table: stack */}`. The marker gives the table
   `class="dk-table--stack"` and is removed. A marker that is not directly
   followed by a table does nothing, and the build warns.
3. **Stacked rows.** Every body cell of a stacked table gets
   `data-label="<its column header>"`. The scroll region is the only scroller,
   and it is the size container `dk-table` (`container: dk-table /
   inline-size`); the table inside goes back to `display: table; overflow:
   visible`. When the region is narrower than `--dk-table-stack-below`
   (default `40rem`), each row becomes a block of label/value lines.

   Doc Kitty emits the whole stacked state under its own `@container dk-table`
   query: the rows' and cells' `display`, the hidden header row and the label.
   The header row is hidden from sight but stays in the accessibility tree. The
   label is generated content with empty alternative text (`content:
   attr(data-label) / ""`), so a screen reader does not hear it twice. A theme
   needs no query of its own. It sets the label's colour and weight with two
   tokens, `--dk-table-stack-label-color` (default: the strong text colour) and
   `--dk-table-stack-label-weight` (default: semibold), which the generated rule
   reads, whatever its own specificity. For anything else it may style
   `.dk-table--stack :is(td, th)[data-label]::before`, which is drawn only while
   the table is stacked, because the content exists only then.
4. **Semantics kept.** A stacked table also carries the explicit ARIA table
   roles (`table`, `rowgroup`, `row`, `columnheader`, `rowheader`, `cell`).
   Changing a cell's `display` drops table semantics in WebKit, and the roles
   put them back. A marked table with no header text cannot be labelled, so it
   is not stacked, and the build warns.
5. **The breakpoint is read at build time.** A custom property cannot be used
   in an `@media` or `@container` condition. The build reads
   `--dk-table-stack-below` from the merged theme's `tokens` object and writes
   it into the generated `virtual:doc-kitty/tables.css`, which follows the
   component sheet in `customCss`. The `tokens` of every layer count, a brand
   merged through `extends` included, and the last layer wins. A theme that
   sets the property only in a CSS file does not move the breakpoint; the build
   warns when one of its `customCss` sheets declares it. A value that is not a
   plain length falls back to `40rem`, with a warning.

## Consequences

### Positive

- Wide tables are reachable and named for keyboard and screen-reader users, on
  every site, with no author action.
- Descriptive tables read well on a phone. Comparison matrices and unmarked
  tables are never reflowed.
- The HTML-comment marker is invisible on GitHub and in other Markdown
  renderers, and needs no option such as `markua: true`. The MDX form is a JSX
  comment, which a plain Markdown view (GitHub's rendering of an `.mdx` file,
  the OKF export of its source) shows as text, like the rest of a page's MDX
  syntax.

### Negative

- Every table is a tab stop, even one that fits and does not scroll. Removing
  the tab stop when there is nothing to scroll would need script, and these
  pages ship none for tables.
- A theme can move the breakpoint only through its `tokens` object.
- A marker inside a paragraph, rather than on its own line, is neither applied
  nor reported.

### Risks

- An engine without alternative text for generated content (Safari before
  17.4, Firefox before 128) uses the plain `content: attr(data-label)`
  fallback, so a screen reader there may hear a stacked cell's label next to
  its column header. The visible label was kept for those readers.
- WebKit/VoiceOver, Firefox/NVDA and JAWS were not tested; the CI lane has
  Chromium only. The explicit roles follow the documented fix for the WebKit
  behaviour, but no assistive technology other than Chromium's accessibility
  tree has confirmed it.
- Tables outside the Markdown pipeline, such as the OpenAPI reference pages
  that `starlight-openapi` renders, get no region.

## Alternatives considered

### A Markua attribute list (`{class: stack}`)

Markua's attribute lists only exist on sites with `markua: true`, and GitHub
shows them as literal text.

### A container directive (`:::table-stack`)

It needs `remark-directive`, which is not always on, and it is visible on
GitHub.

### Stacking every table on narrow screens

That reflows comparison matrices, which the ruling excludes.

### A script that removes the tab stop when a table fits

It is possible later. It adds JavaScript to every page with a table, for a
small gain.

## References

- Issue #564.
- Operation Open Door grounding, §2.9 ruling D4 and the §2.10 contract
  (`open-kitty/open-kitty.github.io@op/open-door-grounding`).
- Adrian Roselli, "Tables, CSS Display Properties, and ARIA" (2018, updated),
  on the WebKit behaviour.
