# Implementation Plan: Open Door: images for any docsDir, title backdrop, footer headings, tables

**Branch**: `issue-562-open-door` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

## Summary

Five work packages, done in order and on one branch:

1. **WP01 (#561).** A generated image table replaces the three literal globs.
2. **WP02 (#562).** The `title_backdrop` capability, recorded in ADR-0097.
3. **WP03 (#563).** Visible footer group headings, plus a `footer.pageFormats.label` option.
4. **WP04 (#564).** Table scroll regions, and opt-in stacked rows recorded in ADR-0098.
5. **WP05 (#565).** A decision recorded in ADR-0099, with a pinning test.

WP02 depends on WP01's resolver. The others are independent of each other, and
sequential only because they share a branch and goldens.

## Approach (A)

### WP01: the image table

- In `manifest.ts`, add a second virtual module, `virtual:doc-kitty/doc-images`:
  - The integration receives the resolved absolute `docsDir`. `config.ts`
    already computes it for `DK_DOCS_ROOT`.
  - At load time, the module walks it with `fs`: every
    `png|jpg|jpeg|webp|avif|gif`, dot directories included, `node_modules` and
    `_meta` excluded.
  - It emits one static import per file and exports
    `docImages: Record<docsRelPath, ImageMetadata>` and
    `docsDir: <docsDir relative to the Astro root, posix>`.
  - In dev, the watcher invalidates the module when a file is added or removed
    under `docsDir`.
- In `image-paths.ts`, add `resolveDocImage(src, filePath, docsDirRel, table)`.
  - It strips the `docsDir` prefix from `entry.filePath` and resolves the
    page-relative `src` against it, giving a docs-relative key.
  - It returns `{image}`, `{missing: key}` for a local path that is not in the
    table, or `{verbatim}` for an absolute or remote path.
  - `resolveColocatedKey` and `matchGlobKey` are removed, since nothing else
    uses them. Their tests move to the new function.
- `warnMissingImage(page, field, key)` logs at most once per page, field and
  key: the head and the body render the same page, so a plain log would print
  twice.
- PageHero, HeadShare and Persona call the shared helper.
- Fix the HeadShare comment.
- **Rejected: `image()` in the schema** (research §2). It changes the data
  shape and makes a missing file fatal.

### WP02: title backdrop

- **Schema and gate.**
  - `title_backdrop: z.union([z.literal(true), z.object({src, alt?, position?}).strict()]).optional()`
    in the schema and in `validate-frontmatter.mjs`.
  - Add the field to `STATUS_GOVERNABLE_FIELDS`, then
    `pnpm generate:doctrine`.
- **Theme.** `DocKittyAssets.titleBackdrop?: string`.
- **Manifest.** Statically import the asset as `themeTitleBackdrop`, only when
  it is set, the same way `socialImage` works.
- **New component**, `components/TitleBackdrop.astro`, which receives the
  resolved `ImageMetadata`, `alt` and `position`:
  - It renders `.dk-title__art` with `<Image class="dk-title__img">`, using
    `widths [640, 1024, 1600, 2400]`, `sizes`, `loading="eager"` and
    `decoding="async"`.
  - `position` is sanitised against `/^[a-z0-9%.\s-]+$/i` and set as an inline
    `object-position`.
- **PageTitle.**
  - It computes the backdrop: page art resolves through WP01; `true` falls back
    to `themeTitleBackdrop`; anything unresolved warns and renders plain.
  - When there is a backdrop, it wraps the three existing sections in
    `<header class="dk-title dk-title--backdrop" data-dk-title-backdrop>`, with
    `.dk-title__body` around them.
  - The plain branch keeps the current template untouched. The two branches are
    separate expressions, so a plain page's whitespace does not move.
- **CSS** (global, `dk-components.css`, so a theme can style it):
  - Grid: art and body in one cell when `@container (min-width: 40rem)`.
    Narrower, the art is a band above the body (`aspect-ratio: 3 / 1`,
    `max-block-size: 10rem`, `object-fit: cover`).
  - Wide: the body sits over `--dk-title-backdrop-scrim`, with a solid
    `background-color` fallback on `.dk-title__art`. The H1, band text, updated
    and description use `--dk-title-backdrop-fg`.
  - Narrow: the body uses normal page colours.
  - Tokens are added to `DEFAULT_TOKENS` and `theme.css`, mode-independent:
    - scrim `rgb(0 0 0 / 0.62)`;
    - fg `#ffffff`;
    - min-height `16rem`;
    - radius `var(--dk-radius-lg)`.

    White on 62 % black over a pure-white pixel gives rgb(97,97,97), about
    6.2:1, which is AA in both themes.
  - The status pill keeps its own colours.
- **Share image:** HeadShare is untouched by the backdrop. A test asserts that
  `og:image` does not change.
- **ADR-0097** records the capability, the markup contract, its tokens and the
  rejected routes (0 and 2).

### WP03: footer headings

- `footer: { machineEntryPoints?: false | {label}, pageFormats?: {label} }`.
  Validate it; the default label is `This page as data`.
- Footer.astro wraps both groups in `<section class="dk-machine-data">`, only
  when at least one renders.
  - Each nav has `aria-labelledby` pointing to a visible
    `<h2 class="dk-machine-data__heading" id="dk-machine-data-site|page">`.
  - **Heading level:** `h2`. Starlight builds the TOC
    from the Markdown headings, not the footer, so a footer `h2` never enters
    it. Pagefind indexes only `[data-pagefind-body]`, which the footer is
    outside.
- The components return whether they render, through a pure function used in
  Footer: `machineEntryPoints(servedSurfaces())` and `currentPageLinks`.
- Update the golden `page.html` and `footer-links` tests deliberately.
- The section also adds Starlight-neutral styles: a small heading
  (`--dk-text-xs`, uppercase eyebrow, muted colour).

### WP04: tables

- **A new remark plugin, `table-stack-marker`**, always on:
  - An `html` node matching `<!--\s*dk-table:\s*stack\s*-->`, or an MDX
    `mdxFlowExpression` `/* dk-table: stack */`, directly followed by a `table`,
    sets `table.data.hProperties.className = ['dk-table--stack']` and removes
    the marker.
  - A marker that is not followed by a table warns. So does a stacked table
    with no header row.
- **A new rehype plugin, `table-scroll-region`**, always on, placed after
  `singleH1`:
  - It wraps every `table` element whose parent is not already a
    `.dk-table-scroll`.
  - Label: the `caption` text, else the nearest preceding `h2` to `h6` text,
    with ` (2)` and so on for repeats under the same heading, else `Table N`.
  - For `dk-table--stack`, it takes the column header texts from `thead` and
    sets `data-label` on each `tbody td` and `th`. It also adds the ARIA roles
    `table`, `rowgroup`, `row`, `columnheader`, `cell` and `rowheader`.
- **CSS**, in `dk-components.css` and `print.css`:
  - `.dk-table-scroll { overflow-x: auto; container-type: inline-size }`,
    keeping Starlight's `margin-top` flow.
  - The table inside goes back to `display: table`, so semantics are not tied
    to `display: block`.
  - A focus-visible ring.
  - Print: `overflow: visible`.
- **Stack query:** the `@container (width < X)` rule is generated.
  - `emitTokenSheet` and the static `theme.css` cannot hold it, because the
    no-theme path uses static CSS.
  - So a small generated virtual CSS module, `virtual:doc-kitty/tables.css`, is
    always added to `customCss`. It holds the container rule with X from
    `resolved.tokens['--dk-table-stack-below'] ?? '40rem'`.
  - `--dk-table-stack-below` is also declared on `:root` in both token sheets,
    for reference.
- **Gherkin CSS:** the `.dk-gherkin__steps > li > :is(table, …)` selectors gain
  `.dk-table-scroll`. Update `starlight-layer-parity.spec.ts`'s query to match.
- **ADR-0098** records the syntax and the alternatives: a Markua attribute
  (needs `markua: true`, shows as text on GitHub), a directive (also visible on
  GitHub), or a class through HTML (no Markdown table).

### WP05: #565

ADR-0099: keep the section index as an index page's OKF page link; the
rationale is research §8. Pin it with a `page-formats.test.ts` case for a hub
with a body. Also add a sentence to the architecture page that describes the
page formats.

## Structure (S)

| Area | Files |
|---|---|
| New modules | `src/lib/doc-images.ts` (plugin and codegen, pure walk), `src/lib/remark/table-stack-marker.ts`, `src/lib/rehype/table-scroll-region.ts`, `src/components/TitleBackdrop.astro` |
| Changed | `manifest.ts`, `config.ts`, `theme.ts`, `styles/theme.css`, `styles/dk-components.css`, `styles/print.css`, `image-paths.ts`, `PageHero`/`HeadShare`/`Persona`, `PageTitle`, `Footer`, `MachineEntryPoints`, `PageFormats`, `chrome-options.ts`, `schema.ts`, `validate-frontmatter.mjs`, `vocabulary-core.mjs`, `markdown-pipeline.ts`, `virtual-modules.d.ts` |
| Tests | `image-paths.test.ts`, new `doc-images.test.ts`, new `doc-images-build.test.ts` (three layouts), new `title-backdrop-build.test.ts`, `chrome-options.test.ts`, `footer-links-build.test.ts`, new `table-*.test.ts`, `schema-validator-parity`, the golden recapture; Playwright `title-backdrop.spec.ts`, `tables.spec.ts`, and `footer-links.spec.ts` updated |
| Docs | ADR-0097/0098/0099, `docs/architecture/theming.md` (assets, tokens), the authoring guide for frontmatter and tables, four changelog fragments |
| Fixture | chrome fixture: `guides/backdrop-page.md` (page art), `guides/backdrop-default.md` (`true`), a page with tables; the harness gains `docsAt` |

## Norms (N)

- No runtime JavaScript.
- The build-time walk is O(number of images), as the eager glob was.
- `position` is sanitised, so no CSS injection through frontmatter.
- Warnings use the `[dk:image]` and `[dk:title-backdrop]` prefixes and are
  deduplicated.

## Safeguards (S)

- Red first: the `../docs` and `.build/docs` build test fails on the pre-fix
  code before WP01.
- Golden diffs are reviewed and justified in the commit message; they are not
  regenerated blind.
- The test policy is followed: the touched Vitest files, the fixture build
  tests, the targeted Playwright specs, and `pnpm lint`, `typecheck`,
  `validate:docs`, `validate:changelog` and `validate:adr-ids`.
- No heavy full suites; CI owns those.
- Contract names are §2.10. Any change is messaged to the coordinator before a
  push.

## Charter check

No conflict:

- Theme contract change: ADR (NFR-006 / ADR-0008).
- Convention field: ADR-0097, plus doctrine regenerated.
- One-column measure (ADR-0053): unchanged. Tables scroll inside the column.
- WCAG 2.2 AA target: met.
