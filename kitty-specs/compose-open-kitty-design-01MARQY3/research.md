# Research: Compose Doc Kitty with Open Kitty Design

Discovery step, 2026-12-26. Three lenses researched this in parallel, one of them opposed (`procedure:adversarial-squad-deployment`). Their reports are under `research/`. Claims marked **verified** were re-checked first-hand by the Mission owner. The rest are as reported, with file:line in the lens files.

| Lens | Profile | File |
|---|---|---|
| Deck styling (#535) | architect-alphonso | [research/lens-deck.md](research/lens-deck.md) |
| Persona default and diagram tokens | analyst-annie | [research/lens-persona-diagrams.md](research/lens-persona-diagrams.md) |
| Opposed | reviewer-renata | [research/lens-opposed.md](research/lens-opposed.md) |

## Decisions

### D1. External brand composition (FR-001): one short ADR, ADR-0094

Main already holds the mechanics, unreleased. Commit 30e5778 (#534) exports the theme type and resolves the favicon from the consumer root. `docs/architecture/theming.md` already reads ADR-0011's "derived, not imported" as Spec-Kitty-only. ADR-0094 therefore records the decision and the boundary, with no new mechanism. It is drafted and Proposed. The Architect accepts it.

### D2. Deck styling (FR-002..005): a `deck` field with two lists, delivered by a deck-only virtual module

- **Shape.** `deck?: { tokenCss?: string[]; customCss?: string[] }`, concatenated in layer order like `customCss`. Two lists are needed because the token sheets must load **before** `dk-reveal-theme.css`, while the look sheets load after it. That sheet's `prefers-color-scheme` `:root` block competes with a brand's light `:root`. FR-003's wording is corrected to match.
- **Name.** The field is not called `deck:` in frontmatter: a per-file `deck:` override is deferred by ADR-0022. A theme-level `deck` field is a different surface, and the ADR must say so.
- **Delivery.** Specifiers are resolved at config time, from the toolkit first and then the consumer root, with the favicon resolver extracted as a shared helper. They are emitted as `?url` imports in a **separate** `virtual:doc-kitty/deck`. They must never reach `customCss`, `GLOBAL_COMPONENT_SHEETS` or `virtual:doc-kitty/manifest`, which in-frame pages import. Keeping them out is how in-frame chrome stays byte-identical (C-002). Whether this works in dev is a **spike** (open question Q1).
- **Overrides.** `DeckLayout`'s `tokenCss` and `deckThemeCss` props win. A passed `[]` switches the theme's sheets off, so DeckLayout's default must change from `[]` to "absent".
- **Unresolvable specifier.** A loud config-time error that names the theme layer. A missing favicon only warns, but a missing deck sheet ships an off-brand deck that nothing else would catch.
- **Also.** The generated token sheet never reaches decks today, which is why `deck.css` re-declares the brand fonts. Linking it on the deck removes that workaround.

### D3. Deck route injection: a second step, conditional, and the Architect's call

Two lenses disagree:

- The deck lens's option B: inject `presentations/[...slug].astro` only when a `kind: Presentation` page exists and the site has no route of its own. Precedents are the print route, the paged hub and gherkin's "leave an existing file alone" rule.
- The opposed lens says no injection. ADR-0021 D2 fixes the route as a site file, and an injected route risks collisions with sites that copied the guide.

Plan: WP for the field plus DeckLayout defaults first (option A). It meets US2 and FR-005, and it alone does not meet SC-001. Then a separate WP for conditional injection, which amends ADR-0021. The deck ADR proposes B, with A as its fallback, and the Architect decides. SC-001 is satisfied only if B is accepted.

### D4. Persona default (FR-006): yes, in `BASE_KIND_LAYOUTS`, not in `DEFAULT_LAYER`

**Verified:** the base kinds live in `src/lib/manifest.ts:85-90` (Hub, Specification). Specification became a default the same way in 0.4.0 (CHANGELOG). Persona comes only from the Spec Kitty theme. For a consumer with no theme it is a **visible** change (Default → passport card), so it gets a fragment and a minor bump (0.10.0). **It also fixes a latent bug** (**verified**): `src/components/PageTitle.astro:87,100,118` suppresses the hero, the `<h1>` and the band for every `kind: Persona` page. With no mapping, the page falls back to `Default.astro` and has no title at all. Today only themes that map Persona hide this, and retiring the Spec Kitty theme would expose it. `.dk-eyebrow` and the passport link target-size rule live only in the brand's `brand-components.css`, so they move into the global component sheets. Risk: `Persona.astro:82` globs `/docs/**` from the consumer root (**verified**). It needs checking for sites whose docs folder is elsewhere.

### D5. Spec Kitty licence cleanup (FR-008): inventory

- **"Swansea"** appears in:
  - `src/themes/spec-kitty/index.ts`, `deck.css` and `brand.css`;
  - the golden `src/tests/fixtures/chrome/golden/css.txt`, whose `stamp.json` holds its sha256: regenerate it with `capture-baseline.mjs` and do not hand-edit it;
  - `tests/consumption/consumer-fixture/src/theme/index.ts`;
  - `docs/architecture/theming-spec-kitty-brand.md`.

  **Verified** by grep. Build outputs and `kitty-specs/` history are excluded. SC-004 is scoped to exclude `kitty-specs/`, because this spec itself names the font.
- **Licence wording:** `brand.css:20-26`, `index.ts:65,111`.
- **Marks:** `assets/` has no NOTICE or README. The SVGs carry "Self-authored" comments, and `social-card.png` has none. Provenance must be recorded or flagged to the Operator. Self-authorship is a claim, not evidence of permission for the Spec Kitty name and marks.

### D6. Retirement (FR-010): the blast radius is larger than the theme folder

**Verified:** toolkit core imports two theme molecules: `src/components/slots/OnThisPage.astro:51-52`, `ExternalReferences.astro:25` and `Related.astro:22` import `ReferenceItem` and `RelatedCard` from `themes/spec-kitty/components/molecules`. They must move into `src/components` (a neutral refactor) **before** retirement. Other dependents are the chrome fixture (a full re-baseline), the consumption fixture, assertion scripts, five unit tests, both sites, three guides, and ADR-0024/0025/0043, which are superseded and not edited.

### D7. Diagram tokens (FR-007): elements escape. Fix the sentinel coverage and add no tokens yet

The lens rendered PlantUML 1.2026.9 (the version CI pins, from Maven Central, SHA1 checked) with the repo's own `injectSkinparam`. It also rendered Mermaid 11.17.1 in Chrome with `SENTINEL_THEME_VARIABLES`. The evidence, scripts and SVGs are in the lens file.

- **PlantUML:** only rectangle and package diagrams are clean. Class, activity, use case, component, state and sequence diagrams keep default literals: `#F1F1F1`/`#181818` shapes, `#FEFFDD` notes, `#E2E2F0` participants, `#EEE` dividers, `#222`/`#555` start/fork. **Verified** on `sequence.svg`: the sentinels and `#E2E2F0`, `#FEFFDD` and `#EEE` sit side by side. In dark mode, labels in sequence and activity diagrams fall to about 1.03–1.3:1 contrast.
- **Mermaid:** flowchart and class diagrams are clean. Sequence arrowheads use a hard-coded `stroke="black"`. State diagrams leak through `compositeBackground` and `altBackground`, which are not pinned.
- **Fix, within the six tokens:**
  - a PlantUML `<style>` block in the preamble (`element`, `arrow`, and a container rule);
  - pinning the two Mermaid variables;
  - a post-render recolour of the `stick*ArrowHead` markers.

  As reported, this leaves 0 escapes across the six PlantUML types. A new `--dk-diagram-note-fill` token stays optional, a design choice for the ADR.
- **Guard:** a test that renders each diagram type through the pinned jar and asserts no non-sentinel literal colour. CI already pins the jar, so this test belongs in the build lane.

## Open questions

- **Q1 (spike):** Do `?url` CSS imports from a generated virtual module work in `astro dev` as well as in build?
- **Q2 (Architect):** Should the toolkit inject the deck route conditionally (D3)?
- **Q3 (Operator):** What permission basis covers the Spec Kitty marks in `src/themes/spec-kitty/assets/`?
- **Q4 (item 7 gate):** `@open-kitty/design` publishes to GitHub Packages, so doc-kitty's CI needs `.npmrc` scope mapping and `packages: read` to install it. PR #536 records that path as verified.
