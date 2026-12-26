# Lens: deck styling on the theme (#535) — architect-alphonso, read-only

Repo HEAD b3d6941. Mission spec: kitty-specs/compose-open-kitty-design-01MARQY3/spec.md (US2 :46-58, FR-002..005 :132-135, C-002 :152, SC-001 :160).

## Current state (evidence)
- `DocKittyTheme` has `customCss`, `assets`, `slots`, `layouts`; no deck field (src/lib/theme.ts:79-92). `ResolvedTheme` :101-110.
- `mergeLayers`: `customCss` concatenates in layer order (theme.ts:423); `assets` shallow per-key last-wins (:424). No way to remove an inherited `customCss` entry. Default layer = `[DEFAULT_TOKEN_SHEET, ...GLOBAL_COMPONENT_SHEETS]` (:353-356).
- Spec Kitty theme `customCss` = tokens.css, brand.css, brand-components.css (src/themes/spec-kitty/index.ts:90-98). tokens.css (per-mode `--dk-*`) and brand.css (chrome) share one list, so the deck cannot be given "the theme's token sheets" from `customCss`.
- Example deck route imports brand files by name: tokens.css?url (example/src/pages/presentations/[...slug].astro:28) and deck.css?url (:35), passed as `tokenCss`/`deckThemeCss` (:63).
- DeckLayout link order: reveal reset/core → base theme.css → `tokenCss` → GLOBAL_COMPONENT_SHEETS → dk-reveal-theme.css → `deckThemeCss` (src/layouts/DeckLayout.astro:169-192). Props default to `[]` (:118). The header says the order is load-bearing (:36-38, :171-172).
- The generated sheet (object `tokens`) never reaches the deck. deck.css re-declares the brand fonts and tracking to work around this (src/themes/spec-kitty/deck.css:26-35, :56-57). It also names Swansea (:57), so the licence fix touches it too.
- Consumer guide route is `<DeckLayout entry={entry} />` with no theme props (docs/guides/consumer-setup.md:501-530). So any non-example consumer deck is unbranded today.
- site/ has no deck route (site/src/pages: api, llms.txt.ts, rss.xml.ts) and no `kind: Presentation` docs (docs/presentations does not exist).

## Q1 Inject the route, or only feed defaults?
- Precedents for injecting: print route, an injected `.astro` page with options passed by a virtual module (src/lib/integrations/print-route.ts:9-14, :138-149); paged-hub, injected only when needed (src/lib/integrations/route-shaping.ts:345-346; `./routes/paged-hub` export in src/package.json:36). Gherkin injects unless the site mounts its own file (`hasOwnScenarioIndexPage`, src/lib/integrations/gherkin.ts:109-112, :171-184), as documented in consumer-setup.md:495-499.
- ADR-0021 D2 says the deck route is `src/pages/presentations/[...slug].astro` (docs/adr/0021-...md:63-67). D3 (one HTML per deck URL, asserted at build) and D4 (URL parity) are mechanism-agnostic (:68-77). Injecting needs an ADR that amends D2.
- SC-001 (spec.md:160) says "with no site-owned deck route". Feeding defaults alone does not meet it. Feeding defaults meets US2 :48 and FR-005 only.
- Injection risk: an unconditional injected route puts DeckLayout's `?url` imports into every build's graph. Those emitted assets would most likely change the golden css.txt, even with zero decks (needs a spike). Gate it like paged-hub: inject only when (a) the docs tree has a `kind: Presentation` page under `presentations/` and (b) the site has no `src/pages/presentations/[...slug].*` of its own. Detecting (a) at `astro:config:setup` needs a docs walk (the content collection is not available yet). route-shaping already walks pages (`shapingPages`, route-shaping.ts:343).

## Q2 Byte-identical in-frame chrome
- Goldens: src/tests/fixtures/chrome/golden/{sidebar.html,page.html,css.txt,stamp.json}. They are compared in src/tests/chrome-baseline.test.ts (stamp pin :34, digests :59-63, sidebar :66-77, and so on). css.txt holds every emitted `.css` in dist (harness.mjs:144-149). Today that is common/ec/print plus pagefind, 6 blocks.
- The fixture builds with specKittyTheme (fixtures/chrome/astro.config.mjs:18-21). It has no deck route or deck page (fixtures/chrome/site/src/pages: api, llms.txt.ts, rss.xml.ts). So DeckLayout is not in its module graph.
- Route isolation today comes from import isolation: deck sheets are `?url`-imported only by DeckLayout and the deck route (DeckLayout.astro:23-28, :51-53; ADR-0022 D5, 0022:67-74). The build asserts it in assert-chrome-artifacts.mjs:1463-1520.
- A deck field therefore leaves the goldens alone, provided that: it is never folded into `customCss` (config.ts:912-914), `emitTokenSheet`, GLOBAL_COMPONENT_SHEETS (theme.ts:153), or `virtual:doc-kitty/manifest` (manifest.ts:133-197, which in-frame carriers import via kind-layouts.ts); and any route injection is conditional, as in Q1. Use a separate virtual module that only DeckLayout imports.

## Q3 From a specifier string to a deck `<link>`
- Manifest precedent: the generated JS emits `import x from "<specifier>"` verbatim (manifest.ts:146-153). Vite resolves the specifier from the virtual importer, which means the consumer root.
- Vite 8.4.4 is in use. It runs CSS `?url` through the CSS pipeline at build: `import "<id>?transform-only"; export default "__VITE_CSS_URL__<hex>__"` (node_modules/.pnpm/vite@8.4.4*/…/chunks/node.js:31377-31391). So a generated `import h from "/abs/deck.css?url"` in a virtual JS module yields a hashed href, as DeckLayout's static imports do. Spike: the dev path (non-bundled branch) and a virtual `.css` id with `?url`. manifest.ts:228-230 keeps query suffixes, so `virtual:doc-kitty/theme.css?url` would plausibly work too.
- Resolution: verbatim specifiers resolve only from the consumer root. Under pnpm strictness a specifier only the toolkit can reach fails. FR-002 asks for #534's order: toolkit first, then consumer root, then path relative to either (favicon.ts:62-94, `resolveFaviconFile`, not exported). Minimal mechanism:
  1. Extract `resolveFaviconFile` into a shared `resolveThemeAsset(spec, resolveFrom, consumerRoot)`.
  2. Add a `doc-kitty:deck` Vite plugin serving `virtual:doc-kitty/deck`. At `astro:config:setup`, take `config.root` (as favicon.ts:129 does) and resolve each specifier to an absolute path. Generate `import __dk_deck_N from "<abs>?url"; export const deckTokenCss=[…]; export const deckThemeCss=[…];`.
  3. DeckLayout imports it and uses `tokenCss ?? deckTokenCss` and `deckThemeCss ?? themeDeckCss` (prop present means explicit override; `[]` switches it off). DeckLayout.astro:118 currently defaults to `[]`, so it must change to `undefined`-aware.
  4. Type it in src/virtual-modules.d.ts.

## Q4 Merge
- Mirror `customCss`: concatenate per sub-list in layer order. Like `customCss`, it has no inherited off switch (theme.ts:423). A consumer turns a brand deck sheet off with the route prop (the explicit override) or by not extending the brand. Placing it under `assets.deckCss` would make it last-wins per key (theme.ts:424). A consumer could then clear it, but would have to re-list the brand sheets to extend them, which breaks the "refines a subset" model.
- Shape: two lists, `deck?: { tokenCss?: string[]; customCss?: string[] }`. Token sheets must stay before dk-reveal-theme.css. That sheet declares neutral dark `--dk-color-*` in `@media (prefers-color-scheme: dark) :root` (dk-reveal-theme.css:85-99, same specificity as the brand's light `:root`). With JS off and the OS in dark mode, the order decides whether neutral dark or brand light wins. FR-003's "token sheets … after dk-reveal-theme.css" (spec.md:133) is therefore ambiguous. Recommend: tokens in the existing `tokenCss` slot, deck sheets after the map.
- Optional: link the generated sheet (`virtual:doc-kitty/theme.css?url`) in place of base theme.css on the themed path. This removes deck.css's font re-declarations. It changes deck bytes but not the in-frame goldens.

## Q5 Unresolvable specifier
- Favicon warns and continues, because a missing mark must not fail a build and Starlight needs a path at config time (favicon.ts:103-106, :161). An unresolvable `customCss` or slot specifier fails the build in Vite. Slot names fail loudly (theme.ts:439-449, ADR-0052).
- Recommend failing loudly at config time, naming the layer (`themeOwner`, theme.ts:389-390) and the specifier. A missing deck sheet silently ships an off-brand deck, and no smoke check catches it the way the nightly Lighthouse run catches a favicon 404. A warning would also be acceptable, but it diverges from `customCss`.

## Options
A. Defaults only: deck field plus `virtual:doc-kitty/deck`. DeckLayout reads the defaults, and the example route becomes `<DeckLayout entry={entry}/>`. Small, needs no ADR-0021 amendment, golden-safe. Fails SC-001: sites still copy the route file.
B. A plus a conditional injected route (`./routes/deck-injected`, an .astro page): inject only when a deck exists and the site has no own file. Meets SC-001 and lets example/ delete its route. Needs an ADR amending ADR-0021 D2, a docs walk at setup, and a route-collision test. Unconditional injection risks css.txt.
C. `assets.deckCss` (single list, last-wins) plus manifest export. Smallest type change. But it puts token sheets in the wrong slot (Q4), gives last-wins semantics, and the manifest is in the in-frame graph, so deck sheet imports would leak into in-frame CSS. Reject.

Recommendation: B, landed in two steps: A first (FR-002/003/005, golden-safe), then injection with an ADR (FR-004/SC-001). Use a dedicated deck virtual module, `deck: { tokenCss, customCss }` concatenated per layer, resolution shared with favicon, and loud errors.
