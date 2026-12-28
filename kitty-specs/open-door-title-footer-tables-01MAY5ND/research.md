# Research: code grounding for Operation Open Door (#561 to #565)

Read-only grounding pass on `issue-562-open-door` at `349610b` (= `v0.10.0`),
28 December 2026. Scratch builds ran under `example/.dk-test-chrome/spike/`
(gitignored) and were not committed. The intent and the cross-repository
contract come from the Operation Open Door grounding,
`open-kitty.github.io@op/open-door-grounding:.open-door/grounding-and-approach.md`
(§2.3, §2.9 rulings D1 and D4, and the §2.10 contract).

## 1. Target files and what each one does

| File | Lines | Responsibility |
| --- | --- | --- |
| `src/components/PageTitle.astro` | 143 | Carrier. Hosts `dk:page-hero`, Starlight's `<h1 id="_top">` and `dk:metadata-band`, then the draft notice, OpenAPI nav, print control and print layer. Skips all three on `kind: Persona`. |
| `src/components/slots/PageHero.astro` | 66 | Renders `hero_image` as `<figure class="dk-hero">` through `astro:assets`. Globs `'/docs/**/*.{png,…}'`. |
| `src/components/slots/HeadShare.astro` | 150 | Share-image chain `social_thumb → hero_image → theme socialImage → toolkit default`, emitted at 1200×630. Same glob. The prop comment at `:41` states the chain backwards. |
| `src/layouts/Persona.astro` | 255 | Passport card. The avatar comes from `hero_image` through the same glob (`:82`). |
| `src/components/slots/image-paths.ts` | 101 | Pure path math: page-relative `src` to a glob key; SVG fallback for share cards. Covered by `image-paths.test.ts`. |
| `src/lib/manifest.ts` | 266 | `virtual:doc-kitty/manifest`: static imports of layouts, slots, `themeSocialImage`, the opt-in print layer and comments. |
| `src/lib/theme.ts` | 552 | Theme contract, merge, token catalog (`DEFAULT_TOKENS`, light and dark). `DocKittyAssets = {logo, favicon, socialImage, fonts}`. |
| `src/components/Footer.astro` | 67 | Comments, Starlight footer, `MachineEntryPoints`, `PageFormats`, `dk:site-footer` host. |
| `src/components/slots/MachineEntryPoints.astro` | 43 | `nav.dk-machine-links[aria-label=<footer.machineEntryPoints.label>]`, default label `Machine-readable`. |
| `src/components/slots/PageFormats.astro` | 52 | `nav.dk-page-formats[aria-label="This page as data"]` (hard-coded), `dk-pill dk-pill--neutral` links. |
| `src/lib/chrome-options.ts` | ~200 | Shape, validation and reader of the chrome options. `footer` accepts only `machineEntryPoints`. |
| `src/lib/integrations/markdown-pipeline.ts` | 152 | Always-on rehype/remark plugins (`singleH1`, `deckSplit`), the single `remark-directive` owner. |
| `src/lib/schema.ts` / `src/scripts/validate-frontmatter.mjs` | 980 / 974 | Build schema and standalone gate. Kept in step by `schema-validator-parity.test.ts`. |
| `src/lib/vocabulary-core.mjs` | 1630 | Field vocabulary (`STATUS_GOVERNABLE_FIELDS` names `hero_image`). It feeds `doctrine/kitty-variation/` (`pnpm generate:doctrine`). |
| `src/lib/page-formats.ts` | ~150 | Footer and head page-format links; the OKF link is `bundlePathOf(nodeId)`. |

## 2. Spike: resolving images for any `docsDir` (#561)

Reproduced the defect. In a copy of the chrome fixture with the docs tree moved
to `../docs` (loader base and `docsDir` both `../docs`), a page with
`hero_image: {src: ./assets/hero.png}` built with an empty `dk:page-hero` host
and an `og:image` that fell back to the theme's `social-card`, with no warning.

Two approaches were spiked against that build.

**(a) The content schema's `image()` helper.** A schema extended with
`spike_img: {src: image(), alt}` resolved `./assets/hero.png` under `../docs`
to `ImageMetadata`. Costs:

- `entry.data.hero_image.src` would change from a string to an object. That
  breaks any theme slot that reads it (the site's Route 0 opener reads
  `entry.data`), the agent-API's frontmatter view and the standalone gate's
  parity.
- A missing file fails the build (`ImageNotFound`). The issue asks for a
  warning, and 0.10.0 renders nothing.
- `social_thumb` also takes a bare string that may be a public or remote URL.
  That needs a union around `image()`.

**(b) A generated import table.** A Vite plugin walked the resolved `docsDir`
and served a virtual module with one static `import` per image, keyed by the
path below `docsDir`. Under `../docs` it resolved the hero, and `<Image>`
emitted WebP derivatives with a `srcset`. It keeps the frontmatter a string,
leaves an unresolved image as a soft failure that can warn, and does not depend
on Vite's glob root. It also covers `.build/docs`: the old literal glob ignores
dot directories as well as paths outside the root.

**Choice: (b).** It is the only option that keeps the data contract and the
warning behaviour. The lookup keys change from root-absolute (`/docs/a/b.png`)
to docs-relative (`a/b.png`), so `resolveColocatedKey` resolves against the
entry's path below the docs folder. That folder is the same `docsDir` that
`page-formats.ts` already strips from `entry.filePath`.

## 3. Invariants that must survive

| Invariant | Source |
| --- | --- |
| One `<h1>` per page, Starlight's `<h1 id="_top">`; the skip link targets `_top` | `rehype/single-h1.ts`, `single-h1.test.ts`, #191 |
| The band's text stays in Starlight's searchable region (Pagefind) | `PageTitle.astro` header comment (NFR-004) |
| A plain page's title markup does not change; the gating comment explains the whitespace contract | `PageTitle.astro:20-50` |
| `hero_image.alt` is required; the share chain is `social_thumb → hero_image → theme → toolkit`, never an SVG | ADR-0009, #180, `image-paths.ts` |
| Theme contract changes need an ADR; assets merge per key, last wins | `theme.ts:76` (NFR-006), ADR-0008, ADR-0011 |
| Unknown chrome option keys throw `[dk-config]` | `chrome-options.ts` `assertObject` |
| Footer default accessible names stay `Machine-readable` and `This page as data` | #563, `footer-links-build.test.ts` |
| Page formats: routes, conditions and `rel=alternate` unchanged | page-chrome contract `page-formats.md`, `page-formats.test.ts` |
| Schema and standalone gate agree on every field | `schema-validator-parity.test.ts` |
| Doctrine regenerated when the vocabulary changes | `doctrine-kitty-variation.test.ts`, AGENTS.md |
| One content column (no wide-table token) | ADR-0053 |
| Starlight's `table {display:block; overflow:auto}` is in the `starlight` layer, so unlayered `dk-components.css` beats it | `dk-components.css:1010-1040` note, Starlight 0.34+ |

## 4. Gates and ledgers that reference these files

- **Chrome goldens** (`src/tests/fixtures/chrome/golden/page.html`, `css.txt`,
  `sidebar.html`), checked by `chrome-baseline.test.ts`. The footer headings
  change `page.html`; new component CSS changes `css.txt`. Both are recaptured
  deliberately with `pnpm fixture:chrome-baseline`, and the diff is reviewed.
- **`assert-chrome-artifacts.mjs`** checks the hero page's `og:image` against
  `hero_image` on the example. It must stay green, and it gains backdrop and
  footer checks.
- **Visual screenshots** (`tests/a11y/__screenshots__`): the footer headings
  move the bottom of the home and chrome shots. They are updated in the CI
  image, not ratcheted locally (see §7).
- **`layout-css-contract.test.ts`, `print-css.test.ts`,
  `starlight-layer-parity.spec.ts`**: selectors next to tables and the title.
- **`slot-names-config.test.ts`**: no new slot is added, so it is untouched.
- **`validate:docs` / `validate:changelog` / `validate:adr-ids`**: new ADRs take
  0097 to 0099 (no open PRs; `main` ends at 0096). There is one changelog
  fragment per issue.

## 5. Test seams and their cost

- Pure modules (`image-paths.ts`, `chrome-options.ts`, `page-formats.ts`, the
  new rehype pass): Vitest in milliseconds.
- `buildChromeFixture({options, files, env})`: a real build of the frozen
  fixture, about 20 to 40 s, cached by request key. Docs at `../docs` need a
  harness extension: the fixture always copies `docs/` next to the config.
- Playwright: projects over prebuilt dists (`pnpm build:test-dists`). The
  unthemed chrome fixture runs the Axe cells.

## 6. Interactions

- **Gherkin step tables** (`gherkin/mdast.mjs`) go through the same rehype
  stage, and `dk-components.css` targets `.dk-gherkin__steps > li > table`. The
  wrapper must keep that rule working.
- **Decks** render Markdown through the same pipeline (out of frame). The
  wrapper must not change deck layout.
- **The site's Route 0 spike** reads `entry.data` from a `dk:page-hero` slot.
  The capability keeps `dk:page-hero` inside the body, so a theme slot still
  renders there.
- **Open Kitty Design** sets its look through `customCss` files only, with no
  `tokens` object. That matters for the table breakpoint (§8).
- No P0s are open. No sibling run touches these files.

## 7. Churn (90 days)

These files had one commit in the last 90 days, the 0.10.0 page-comments and
full-width work, already on `main`. That is low churn, and nothing is in
flight.

## 8. Design findings carried into the spec

- **Breakpoints cannot be custom properties.** `var()` is not allowed in
  `@media` or `@container` conditions. `--dk-table-stack-below` is therefore
  read at build time from the theme's `tokens` object (default `40rem`) and
  written into a container query. The coordinator was told before any push
  (contract note, 28 December).
- **Stacked rows and table semantics.** Changing `display` on `tr`/`td` drops
  table semantics in WebKit. Stacked tables therefore also carry the explicit
  ARIA table roles (`table`, `rowgroup`, `row`, `columnheader`, `cell`). Only
  Chromium's accessibility tree can be checked in this container.
- **#565 rationale.** For an index page, the OKF page link is the section index
  (`bundlePathOf`). It lists the README body (`<id>.md`) first and then the
  children, which mirrors the rendered hub (body plus child cards). Pointing
  the link at the body alone would drop the children. The root page's link
  equals the bundle link because the root index is the bundle's entry list.
  This is recorded as a decision, and nothing is built.

## 9. Discovery squads

See `research/discovery.md`, filled in from the two read-only squads.
