# Mission Specification: Open Door: images for any docsDir, title backdrop, footer headings, tables

**Mission Branch**: `issue-562-open-door` (single branch, PR-bound to `main`)
**Created**: 2026-12-28
**Status**: Draft
**Input**: Issues #561, #562, #563, #564 and #565. The source is the Operation
Open Door grounding and approach on `open-kitty.github.io@op/open-door-grounding`:
§2.3, the Operator rulings of 28 December 2026 (D1: Route 1, a Doc Kitty
capability; D4: stacked mobile tables are in scope now) and the cross-repository
contract in §2.10. The coordinating session dispatched it. Code grounding:
[research.md](./research.md).

## Intent summary

- **Who:**
  - an author on any Doc Kitty site, including those whose `docsDir` is not
    `docs`;
  - a reader on a phone or desktop, including with a screen reader;
  - a theme author: Open Kitty Design styles these surfaces;
  - a site owner: open-kitty.github.io picks which pages get art.
- **Outcome:**
  - Images authored in frontmatter resolve on every site.
  - A page can open on chapter art behind its live title.
  - The footer's link groups have visible names.
  - Tables stay usable on narrow screens.
  - The root OKF link question is settled.
- **Invariants:**
  - one H1 with `id="_top"`;
  - the band's text stays searchable;
  - plain pages keep their markup;
  - `hero_image` and the share chain are unchanged apart from the bug fix;
  - no page-name registry;
  - no consumer-specific branches;
  - no new theme system.

## Domain language

| Term | Meaning | Avoid |
|---|---|---|
| **title block** | The page's hero host, `<h1 id="_top">` and metadata band, in that order. | "header" alone (Starlight's site header) |
| **title backdrop** | Decorative art composed behind the live title block, opted into per page. | "banner", "hero" (`hero_image` is a different field) |
| **page art / default art** | A backdrop set by the page (`{src}`) / taken from `assets.titleBackdrop` (`true`). | "theme image" |
| **scrim** | The neutral overlay between the art and the text that guarantees contrast. | "tint" |
| **scroll region** | The labelled, focusable `div` every Markdown table sits in. | "wrapper" in docs for readers |
| **stacked table** | An opted-in descriptive table that shows one row as a label/value list on narrow widths. | "responsive table" (vague) |
| **comparison matrix** | A table read across rows and columns; never stacked implicitly. | — |

## User scenarios and testing

### User Story 1: images resolve for any docs folder (P1, #561)

An author sets `hero_image: {src: ./assets/x.png, alt: …}` on a page of a site
whose `docsDir` is `../docs` or `.build/docs`. The hero renders, the page's
`og:image` is that image, and a Persona avatar renders. If the file is missing,
the build warns and names the page and the path.

**Why this priority**: every consumer except the example silently loses hero,
share and avatar art. The title backdrop depends on the same resolution.

**Independent test**: build the chrome fixture with the docs tree at `docs`,
`../docs` and `.build/docs`. Each build renders the hero, the share image and
the avatar, and a missing file warns.

**Acceptance scenarios**:

1. **Given** `docsDir: '../docs'` and a colocated hero image, **when** the site
   builds, **then** the page shows `<figure class="dk-hero">` with a `srcset` and
   `og:image` points to a derivative of that image.
2. **Given** the same page under `.build/docs`, **then** the same holds.
3. **Given** `hero_image.src` names a missing file, **then** the build logs a
   `[dk:image]` warning naming the page and the path, renders no hero and falls
   the share image back as before.
4. **Given** `social_thumb` is a public or remote URL, **then** it is used
   verbatim, as before.

### User Story 2: a chapter opener behind the live title (P1, #562)

A site owner sets `title_backdrop: true` on some pages (default art) and
`title_backdrop: {src, alt?, position?}` on others (page art). Readers see the
title, status and description over the art in light and dark mode. On a phone,
the art shows as a compact crop above the text. Search, the skip link and
screen readers find the same single H1 and band as on a plain page.

**Why this priority**: Operator ruling D1. Open Kitty Design and the site build
against this contract in parallel.

**Independent test**: build the fixture with page art, default art, `true`
without a default, and a plain page. Check the markup, the warnings, the share
image and the rendering at 1440, 1024 and 390 px in both modes.

**Acceptance scenarios**:

1. **Given** `title_backdrop: {src: ./assets/art.png}`, **then** the title block
   is wrapped in `<header class="dk-title dk-title--backdrop"
   data-dk-title-backdrop="page">`, with `.dk-title__art > img.dk-title__img[alt=""]`
   and `.dk-title__body` holding the unchanged hero host, H1 and band host.
2. **Given** `alt` is set, **then** the image carries that alt text.
3. **Given** `title_backdrop: true` and a theme or site `assets.titleBackdrop`,
   **then** `data-dk-title-backdrop="default"` and the default art renders.
4. **Given** `true` with no default configured, **or** a `src` that does not
   resolve, **then** the page renders plain and the build warns.
5. **Given** no `title_backdrop`, **then** the title markup is what 0.10.0
   emitted.
6. **Given** any backdrop page, **then** there is exactly one `<h1>`, it has
   `id="_top"`, Pagefind indexes the title and band text, and `og:image` is not
   the backdrop.
7. **Given** a 390 px viewport, **then** the art sits above the text as a
   compact crop and the text is on the page background.
8. **Given** a wide viewport in light or dark mode, **then** the text sits on
   the scrim. Text contrast is at least 4.5:1 measured on the rendered pixels
   behind it, and at least 4.5:1 against the solid fallback when the image does
   not load.

### User Story 3: the footer's link groups have visible names (P2, #563)

A reader sees a short heading over the site's machine-readable links and over
this page's data links. A screen reader user hears the same group names as
today.

**Acceptance scenarios**:

1. **Given** defaults, **then** the footer has `<section class="dk-machine-data">`
   holding both navs. Each nav is labelled by a visible `.dk-machine-data__heading`
   through `aria-labelledby`, and the names are `Machine-readable` and `This page
   as data`.
2. **Given** `footer.pageFormats.label: 'Page data'`, **then** that is the
   page-formats heading and name.
3. **Given** `footer.machineEntryPoints: false`, or a page with no page
   formats, **then** only the remaining group renders. When both groups are
   absent, the section is absent.
4. Links, conditions, `rel=alternate` and pill classes are unchanged.
5. An invalid `footer.pageFormats` (an unknown key or an empty label) throws a
   `[dk-config]` error.

### User Story 4: tables on narrow screens (P2, #564)

Every Markdown table is in a scroll region a keyboard user can focus and a
screen reader announces by name. An author marks a descriptive table to stack:
on a narrow content column each row reads as a list of "header: value" pairs,
with table semantics kept.

**Acceptance scenarios**:

1. **Given** any Markdown table, **then** it is the only child of `<div
   class="dk-table-scroll" role="region" tabindex="0" aria-label="…">`. The label
   names the table: its caption if it has one, otherwise the nearest preceding
   heading, otherwise "Table N".
2. **Given** the opt-in marker before a table, **then** the table gets
   `class="dk-table--stack"` and every body cell gets `data-label` from its
   column header.
3. **Given** a content column narrower than `--dk-table-stack-below` (default
   40rem), **then** a stacked table shows each row as a block of label/value
   lines. Wider, it is an ordinary table.
4. **Given** a stacked table in the accessibility tree, **then** it is still a
   table with rows, column headers and cells.
5. **Given** an unmarked table or a comparison matrix, **then** it is never
   stacked.
6. Gherkin step tables, deck tables and print output keep their layout.

### User Story 5: the root OKF page link (P3, #565)

The maintainers decide whether the page-level OKF link of an index page points
to the page body or to the section index, and record why.

**Acceptance**: an ADR records the decision. If the link does not change, a
test pins the mapping and the docs say what a reader gets.

### Edge cases

- A long title wraps inside the backdrop without overflowing it; the minimum
  height grows with the text.
- A backdrop page that also sets `hero_image` keeps its hero figure inside the
  body.
- A draft backdrop page shows the draft notice after the header, as now.
- A Persona page ignores `title_backdrop`, since it renders no title block.
- `position` takes only characters valid in `object-position`; anything else is
  dropped with a warning.
- A table with no header row gets the scroll region but cannot stack. If it is
  marked to stack, the build warns.
- In MDX, the marker is written as `{/* dk-table: stack */}`.

## Requirements

### Functional Requirements

| ID | Title | User Story | Priority | Status | Delivery | No-op passable? |
|----|-------|------------|----------|--------|----------|-----------------|
| FR-001 | Image lookups for `hero_image`, `social_thumb` and the Perso | US1: Image lookups for `hero_image`, `social_thumb` and the Persona avatar resolve page-relative paths below the configured `docsDir`, whatever it is: inside or outside the Astro root, or in a dot directory. | High | Open | [build] | no |
| FR-002 | An authored local image that resolves to nothing logs one `[ | US1: An authored local image that resolves to nothing logs one `[dk:image]` warning per page and field, naming both. | High | Open | [build] | no |
| FR-003 | The HeadShare comment states the chain in its real order | US1: The HeadShare comment states the chain in its real order. | High | Open | [build] | no |
| FR-004 | `title_backdrop: true | {src: string, alt?: string, position | US2: `title_backdrop: true | {src: string, alt?: string, position?: string}` is accepted by the build schema and the standalone gate, with parity. | High | Open | [build] | no |
| FR-005 | `assets | US2: `assets.titleBackdrop` is an importable path, merged per key like the other assets, and statically imported through the manifest only when set. | High | Open | [build] | no |
| FR-006 | A backdrop page renders the §2 | US2: A backdrop page renders the §2.10 markup. A plain page's markup is unchanged. | High | Open | [build] | no |
| FR-007 | The backdrop image is decorative (`alt=""`) unless `alt` is  | US2: The backdrop image is decorative (`alt=""`) unless `alt` is given. It uses optimised derivatives with a `srcset` and loads eagerly. | High | Open | [build] | no |
| FR-008 | Neutral custom properties `--dk-title-backdrop-scrim`, `-fg` | US2: Neutral custom properties `--dk-title-backdrop-scrim`, `-fg`, `-min-height` and `-radius`, with a solid fallback colour behind the art. | High | Open | [build] | no |
| FR-009 | The backdrop is never part of the share-image chain | US2: The backdrop is never part of the share-image chain. `hero_image` behaviour is unchanged. | High | Open | [build] | no |
| FR-010 | `true` with no default, or an unresolved `src`, renders plai | US2: `true` with no default, or an unresolved `src`, renders plain and warns. | High | Open | [build] | no |
| FR-011 | The footer groups get visible headings, a wrapping `section` | US3: The footer groups get visible headings, a wrapping `section`, and a new `footer.pageFormats.label` option. The existing option is unchanged. | Medium | Open | [build] | no |
| FR-012 | Every Markdown table is wrapped in a labelled, focusable scr | US4: Every Markdown table is wrapped in a labelled, focusable scroll region. | Medium | Open | [build] | no |
| FR-013 | An opt-in marker stacks a table below the breakpoint, with ` | US4: An opt-in marker stacks a table below the breakpoint, with `data-label` on body cells and table semantics kept. The syntax is in an ADR. | Medium | Open | [build] | no |
| FR-014 | `--dk-table-stack-below` defaults to `40rem` | US4: `--dk-table-stack-below` defaults to `40rem`. A theme's `tokens` object may set it, and the build writes it into the container query. | Medium | Open | [build] | no |
| FR-015 | A decision on #565, with its rationale in an ADR | US5: A decision on #565, with its rationale in an ADR. | Medium | Open | [build] | no |

### Non-Functional Requirements

| ID | Title | Requirement | Category | Priority | Status |
|----|-------|-------------|----------|----------|--------|
| NFR-001 | WCAG 2 | WCAG 2.2 AA: axe has no violations on the new surfaces in light and dark. The focus ring is visible on the scroll region. Footer targets are at least 24 px. | Accessibility | High | Open |
| NFR-002 | No JavaScript is added for any of these  | No JavaScript is added for any of these features. | Performance | High | Open |
| NFR-003 | Golden and chrome artifact assertions ar | Golden and chrome artifact assertions are updated deliberately, and each diff is explained. | Maintainability | High | Open |
| NFR-004 | The doctrine is regenerated if the vocab | The doctrine is regenerated if the vocabulary changes, and the changelog gets fragments only. | Maintainability | High | Open |

### Key entities

- `TitleBackdrop`: `true` or `{src, alt?, position?}`.
- `DocKittyAssets.titleBackdrop?: string`.
- `ChromeOptions.footer.pageFormats: {label}`.
- The image table: a map from the path below `docsDir` to `ImageMetadata`.

## Success criteria

- **SC-001** The fixture builds under `docs`, `../docs` and `.build/docs` all
  render hero, share and avatar images.
- **SC-002** The backdrop fixture pages pass the markup, one-H1, Pagefind and
  share-image checks, and the Playwright checks at 1440, 1024 and 390 px in
  light and dark, themed and unthemed.
- **SC-003** Footer and table axe checks pass. The accessibility tree shows a
  stacked table as a table.
- **SC-004** This repo's `site/` and `example/` build. open-kitty.github.io
  builds against a local link with `title_backdrop` on one page.

## Non-goals

- Open Kitty styling (open-kitty-design#15).
- Choosing which site pages get art (the site performer).
- Consumer-specific conditionals or a page-name registry.
- A parallel theme or footer config.
- A JavaScript-driven table enhancement.
- Changing `hero_image` semantics.

## Cross-repository contract

The names in the grounding's §2.10 are kept. Two clarifications were sent to
the coordinator before any push:

1. `--dk-table-stack-below` is resolved at build time (see research §8).
2. The stack opt-in syntax is the ADR's choice.
