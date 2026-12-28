# Tasks: Open Door: images for any docsDir, title backdrop, footer headings, tables

**Mission**: `open-door-title-footer-tables-01MAY5ND` · **Spec**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md)
**Planning base / merge target**: `issue-562-open-door` (single branch)

## Subtask Index

| ID | Description | WP | Parallel |
|----|-------------|----|----------|
| T001 | Red first: a fixture build test with docs at `docs`, `../docs`, `.build/docs` (harness `docsAt`) | WP01 | |
| T002 | `virtual:doc-kitty/doc-images`: walk, codegen, dev invalidation | WP01 | |
| T003 | `resolveDocImage` + deduplicated `[dk:image]` warning; unit tests | WP01 | |
| T004 | PageHero, HeadShare, Persona use it; fix the HeadShare comment | WP01 | |
| T005 | `title_backdrop` in schema, gate, vocabulary; regenerate doctrine | WP02 | |
| T006 | `assets.titleBackdrop` through theme merge and the manifest | WP02 | |
| T007 | `TitleBackdrop.astro` + PageTitle wrapper; plain branch untouched | WP02 | |
| T008 | Backdrop CSS and neutral tokens (both token sheets) | WP02 | |
| T009 | Fixture pages, build test (markup, warnings, one H1, og:image, Pagefind) | WP02 | |
| T010 | Playwright: 1440/1024/390, light/dark, themed/unthemed, contrast on pixels | WP02 | |
| T011 | ADR-0097 and theming/authoring docs | WP02 | [P] |
| T012 | `footer.pageFormats.label` option and validation | WP03 | |
| T013 | `section.dk-machine-data`, headings, `aria-labelledby` | WP03 | |
| T014 | Footer tests, golden recapture, Playwright footer spec | WP03 | |
| T015 | Remark stack marker (`<!-- dk-table: stack -->`, MDX form) | WP04 | |
| T016 | Rehype scroll region, labels, `data-label`, ARIA roles | WP04 | |
| T017 | Table CSS, generated stack container query, gherkin and print selectors | WP04 | |
| T018 | Unit + build tests, Playwright table spec with axe and the accessibility tree | WP04 | |
| T019 | ADR-0098 and authoring docs | WP04 | [P] |
| T020 | ADR-0099 decision on #565; pin test; architecture note | WP05 | |
| T021 | Changelog fragments for #561 to #565 | WP05 | [P] |

## Work Packages

## Work Package WP01 — Image resolution for any docsDir (#561) ([prompt](tasks/WP01-image-resolution-for-any-docsdir.md))

- **Subtasks**: T001 to T004.
- **Dependencies**: none.

## Work Package WP02 — Title backdrop (#562) ([prompt](tasks/WP02-title-backdrop.md))

- **Subtasks**: T005 to T011.
- **Dependencies**: WP01.

## Work Package WP03 — Footer group headings (#563) ([prompt](tasks/WP03-footer-group-headings.md))

- **Subtasks**: T012 to T014.
- **Dependencies**: WP02 (shared goldens).

## Work Package WP04 — Table scroll regions and stacked rows (#564) ([prompt](tasks/WP04-table-scroll-regions-and-stacked-rows.md))

- **Subtasks**: T015 to T019.
- **Dependencies**: WP03 (shared goldens).

## Work Package WP05 — Root OKF page link decision (#565) and changelog ([prompt](tasks/WP05-root-okf-page-link-decision.md))

- **Subtasks**: T020 to T021.
- **Dependencies**: WP04.

