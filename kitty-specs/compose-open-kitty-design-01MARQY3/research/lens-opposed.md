# Opposed lens (reviewer-renata, read-only) — compose-open-kitty-design mission

## 1. Deck field vs ADRs; simpler options
- ADR-0022:85 claims "Decks inherit the active brand for free through the token catalog". FALSE in practice: the deck route is consumer-owned and hard-codes brand sheets (example/src/pages/presentations/[...slug].astro:28,35 import themes/spec-kitty/tokens.css + deck.css); the documented consumer route passes neither (docs/guides/consumer-setup.md:507-526 `<DeckLayout entry={entry} />`), so a consumer's deck gets toolkit defaults, not its brand. A new ADR must amend ADR-0022 D4/Consequences, not only ADR-0011.
- ADR-0022:66 and slide-decks-design.md:196: per-file `deck:` override is DEFERRED — name the new field differently (theme-level, not frontmatter) to avoid conflating.
- ADR-0022 D5 (:67-75): reveal CSS confined to deck route; deck.css declares :root --dk-font-* (src/themes/spec-kitty/deck.css:52-57), so it can NOT be put in global customCss — a real gap, a field is justified for the LOOK sheet.
- Simpler, no new field for tokens: DeckLayout already has `tokenCss`/`deckThemeCss` props (src/layouts/DeckLayout.astro:104-118). DeckLayout could read the resolved theme's token sheet from the virtual manifest itself → fixes ADR-0022's "for free" claim with zero contract change. Only the look sheet needs a field (or a documented `deckThemeCss` pass in the site route).
- Route injection: ADR-0021 D2 (:63) fixes the route as a FILE `src/pages/presentations/[...slug].astro` in the site. Injecting it from the toolkit collides with example/ and every consumer who followed consumer-setup.md:501-526. Precedent that mitigates: gherkin `/api/scenarios.json` — integration serves it but "a site that already has src/pages/api/scenarios.json.ts can keep it; the integration then leaves it alone" (consumer-setup.md:493-498). If injected, MUST copy that skip-if-file-exists rule, amend ADR-0021 D2, and note site/ (no deck route today: site/src/pages = api, llms.txt.ts, rss.xml.ts) gains an empty route. Recommend scoping: linking only, no injection, in this mission.

## 2. Persona default
- Today base kinds are only Hub + Specification (src/lib/manifest.ts:85-90); Persona comes only via a theme (src/themes/spec-kitty/index.ts:131-134). openKittyTheme has no `layouts` (open-kitty-design/doc-kitty/index.ts), so switching sites loses the passport — that is why (c) exists.
- Behaviour change for theme-less consumers with kind: Persona pages (Default → passport card). Precedent: Specification default shipped as a CHANGELOG "Changed"-style entry in 0.4.0 (CHANGELOG.md:1397-1399) — needs a fragment saying "Before/Now"; pre-1.0 a minor (0.10.0) is the honest bump. Opt-out exists (theme maps Persona→Default.astro, cf manifest.ts:88-89 comment).
- Risk: Persona.astro uses import.meta.glob('/docs/**') (src/layouts/Persona.astro:82) — assumes docs at /docs in the consumer root; verify a consumer with another docs dir. No test found asserting a theme-less Persona renders Default; a11y/visual baselines of any theme-less build with Persona pages would shift (to check).

## 3. External brand composition
- Already partly done post-0.9.0 (unreleased): commit 30e5778 exports DocKittyTheme/DocKittyAssets from /config (src/lib/config.ts:100) and resolves favicon from consumer root (src/lib/favicon.ts:65-93); fragment docs/changelog/unreleased/533-theme-in-its-own-package.md; theming.md:411-434 already says ADR-0011 scoped "derived, not imported" to the Spec Kitty brand (ADR-0011:56-59, :80-83). The amending ADR is largely codifying what main already does — keep it short.
- open-kitty-design workarounds for 0.9.0: derived type `NonNullable<DocKittyOptions['theme']>` (doc-kitty/index.ts:20-21) and faviconForDocKitty() computing a path relative to the toolkit lib dir via import.meta.resolve (index.ts:30-39, silently `undefined` on failure). Peer floor `>=0.9.0 <1`, optional (package.json peerDependencies) — design cannot drop workarounds until floor ≥ the release carrying 30e5778; version skew window.
- pnpm strict: consumer-root favicon resolution only works if the consumer lists @open-kitty/design as a DIRECT dependency; a transitive install won't resolve. Optional peer: if consumer lacks toolkit, import.meta.resolve throws → favicon dropped silently.
- Type skew: the design package ships .ts source (exports "./doc-kitty": "./doc-kitty/index.ts"); TS checks .ts in node_modules (skipLibCheck covers only .d.ts). If design sets a new `deck` field and the consumer has toolkit 0.9.x, `astro check`/tsc errors on excess property and runtime silently ignores it. Design must bump its peer floor in lockstep.
- Design's publishConfig registry is npm.pkg.github.com (package.json) — consumers need an .npmrc scope mapping; CI of doc-kitty needs a token to install it (item 7 blocker).

## 4. Inventory
Swansea (excluding node_modules, gitignored dist/.dk-test-chrome which regenerate):
- src/themes/spec-kitty/index.ts:64 (comment), :66 (display stack), :67 (sans stack), :111 (comment)
- src/themes/spec-kitty/deck.css:56, :57 (stacks), :205 (comment)
- src/themes/spec-kitty/brand.css:20 (licence comment)
- src/tests/fixtures/chrome/golden/css.txt:2 (2 occurrences) — GOLDEN; stamp.json holds its sha256 + toolkitCommit → regenerate via src/tests/fixtures/chrome/capture-baseline.mjs, don't hand-edit (checked by src/tests/chrome-baseline.test.ts)
- tests/consumption/consumer-fixture/src/theme/index.ts:69 (comment)
- docs/architecture/theming-spec-kitty-brand.md:96, :97 (stacks table), :108
- kitty-specs/component-system-and-theme-01M0QHDH/tasks/WP04-brand-tokens.md:153 — historical mission artefact: leave; SC-004 "no repo file" (kitty-specs/compose-open-kitty-design-01MARQY3/spec.md:163) should exclude kitty-specs/ or it self-fails (spec.md itself names Swansea at :97,:101,:138,:152,:161,:163).
- CHANGELOG.md: 0 mentions of Swansea/specKittyTheme → no history to preserve.
Licence wording: brand.css:20-26 ("PROPRIETARY FONTS: Falling Sky / Swansea", "violate ... their licence") — wrong for Falling Sky (OFL-1.1); index.ts:65 "proprietary files are NOT shipped", :111 "No proprietary Falling Sky / Swansea files".
Marks provenance: src/themes/spec-kitty/assets has favicon.svg, logo.svg, social-card.svg, social-card.png; NO NOTICE/README/LICENSE there. Only provenance is inline SVG comments ("Self-authored", "NOT copied from spec-kitty-design"): favicon.svg:2-3, logo.svg:2-7, social-card.svg:2-5. social-card.png has none (binary; presumably rendered from the .svg — unverified). Repo NOTICE files: NOTICE, src/NOTICE (no theme-asset section). Single history commit for assets: 237b248.

## 5. Retirement blast radius (imports of specKittyTheme / themes/spec-kitty)
CORE TOOLKIT depends on the theme dir — retirement cannot just delete it:
- src/components/slots/OnThisPage.astro:51-52, ExternalReferences.astro:25, Related.astro:22 import molecules ReferenceItem/RelatedCard from ../../themes/spec-kitty/components/molecules → must move into src/components first.
- src/scripts/assert-chrome-artifacts.mjs:388-402 (reads tokens.css, brand.css, brand-components.css), :1136
- src/lib/favicon.ts:7,11 (comments); src/tests/image-paths.test.ts:115; theme-favicon.test.ts:15-41,218; print-tokens.test.ts:9,51; diagram-label-contrast.test.ts:281
- fixtures: src/tests/fixtures/chrome/astro.config.mjs:18,21 (golden baseline is brand-themed → full re-baseline); header-theme/astro.config.mjs:17,42; consumer-sidebar/astro.config.mjs:23,45
- tests/consumption/consumer-fixture/src/theme/index.ts:38,52 (extends it); charter-cleanroom.test.ts:11,171,175; CHARTER-EVIDENCE.md:26-27; tests/a11y/markua.spec.ts:113
- sites: site/astro.config.mjs:15,34; example/astro.config.mjs:6,103; example/src/pages/presentations/[...slug].astro:28,35
- docs: guides/theme-header.md:78,85; guides/consumer-setup.md:548,558; architecture/theming-spec-kitty-brand.md (whole page); theming.md:367; ADR-0024:27-105, ADR-0025:41,67, ADR-0043:33,37 (ADRs immutable — leave, supersede)
- export: src/package.json:48 "./themes/*" (wildcard — removal of spec-kitty is breaking for anyone importing it: 0.10.0).
