# Discovery squads (read-only, 28 December 2026)

## Similar surfaces

| Surface | Disposition |
| --- | --- |
| The `/docs/**` globs in PageHero, HeadShare and Persona, and `image-paths.ts` keyed on them | In scope now (WP01): one shared resolver. |
| `hub-cards.ts:36` falls back to `cwd/docs` when `DK_DOCS_ROOT` is unset | Out: `config.ts` always sets it. No reader path reaches the fallback in a build. |
| `schema.ts` loader defaults (`base: 'docs'`, `docs/_meta/*.yaml`) are not tied to `docsDir` | File as an issue: threading the integration's `docsDir` into the loaders is its own design question. |
| CLI defaults of `'docs'` (scaffold, new-doc) | Out: an argument overrides them, and no build or render path uses them. |
| HeadShare comments state the chain two ways (`:7` vs `:41`) | In scope now (WP01). |
| `OpenApiVersionNav` (named by its `<summary>`), `HubPagination`, deck slide nav, metadata blocks, `HubCardList`, Specification details | File as an issue: one audit of landmark names. Each has a visible label or is a control group, so none is the #563 defect. |
| spec-kitty theme `SiteFooter` `nav[aria-label=Footer]` | Out: the theme's own band, and #539 is replacing that theme. |
| Gherkin step tables (`gherkin/mdast.mjs`) and the `.dk-gherkin__steps > li > table` CSS | In scope now (WP04): the wrapper is at the rehype stage, after the results overlay matches mdast tables, and the selectors gain `.dk-table-scroll`. |
| `starlight-layer-parity.spec.ts` query of step tables | In scope now (WP04). |
| Print: the scroll wrapper and the backdrop | In scope now: `overflow: visible` for tables. Print shows the plain title (the art is hidden). |
| Deck tables | In scope now: check that the wrapper does not change the deck layout. |
| OpenAPI reference tables (starlight-openapi, rendered outside the Markdown pipeline) | Out: the rehype pass does not reach them. Noted in ADR-0098. |
| Title-block consumers: `draft-notice.test.ts`, `print-css.test.ts`, `print.spec.ts`, `assert-chrome-artifacts.mjs`, `assert-build-artifacts.mjs` (`<h1 id="_top"`), the golden `page.html` | In scope now: the plain path is unchanged; the backdrop path keeps the class names and the H1 attribute order. |
| Persona's own `<h1 id="_top">` | Out: Persona ignores `title_backdrop`. |

## Tracked issues

| Target | Related | Disposition |
| --- | --- | --- |
| #561 | #434, #266, #22 (earlier docsDir fixes); #180/#208 (share chain); #351 (the core site uses `../docs`) | Closes #561; Refs the rest. The changelog notes that images now appear on `../docs` sites. |
| #562 | #539 (replace the design-derived theme) | Refs. **No theme in Doc Kitty ships default backdrop art**: `assets.titleBackdrop` stays unset in `specKittyTheme`. |
| #562 | #191 (one H1), #187 (`_top`), #378/#385 (print) | Refs; tested. |
| #562 / #563 | #279 (render sources/verified), #150 (edit link), #372 (version banner) | Watch: they touch the same carriers, so expect rebase conflicts. |
| #563 | #290, #292 (created the two groups) | Refs. |
| #564 | #154 (column width), #362 (generated config table), #371 (diagram zoom) | Refs. |
| #565 | #238/#240 (overview pages), #292, #237 | Refs; decision in ADR-0099. |

No duplicates or superseding tickets. None of the five has a milestone or a parent.

## Follow-ups to file (named in the PR)

1. Docs loaders do not follow `docsDir` (`schema.ts` defaults).
2. An audit of landmark names for the remaining aria-label-only regions.
