# Mission Specification: Compose Doc Kitty with Open Kitty Design

**Mission Branch**: `kitty/mission-compose-open-kitty-design-01MARQY3`
**Created**: 2026-12-26
**Status**: Draft
**Input**: The Operator's Cloud Kitty commission, relayed by the Root Dispatcher on 2026-12-26: "compose Doc Kitty with Open Kitty Design". It has eight items, taken over from Operation New Colours.

## Intent Summary (confirmed by the Operator, 2026-12-26)

- **Actor:** a maintainer of an Open Kitty documentation site.
- **Trigger:** they set `theme: openKittyTheme` from `@open-kitty/design`.
- **Outcome:** themed in-frame pages, themed slide decks and the Persona layout, with no site-owned deck route.
- **Invariants:** the toolkit gains no brand dependency, in-frame chrome stays byte-identical, and ADRs stay Proposed for the Architect.
- **Consequences:**
  - The Persona default fixes the missing title on unthemed Persona pages. It is a visible change, so the next toolkit release is a minor (0.10.0).
  - Diagram leaks are fixed by extending sentinel coverage. New tokens are added only where the ADR needs them.
  - The deck ADR proposes conditional route injection, with "DeckLayout defaults only" as its fallback. The Architect decides.

## Scope and units of work

This Mission covers commission items **2–7**. Two items run outside it as Spec Kitty Ops, because each is a one-off with no design to review:

| Item | Unit | Where |
|---|---|---|
| 1. Release 0.9.1 with #534 | Op `01MARQK8` | PR #537 (draft). The tag waits for the Operator |
| 8. Record the evidence that a `GITHUB_TOKEN` install works from another repository | Op `01MARQGW` | PR #536 (draft) |
| 2–7 | This Mission | this branch, then work-package PRs |

**Operator decisions held by this Mission**

- 26 Dec: a theme may declare its slide-deck styling (#535).
- 26 Dec, in this session: the Spec Kitty theme is **retired after item 7**. It stays until both of the repo's own sites run on `openKittyTheme`. It is then removed in a minor release (0.x breaking), with a migration note.

**Architecture held by this Mission.** Wayfinder `docs/architecture/ecosystem-portfolio.md`, "An independent design identity":

- Doc Kitty stays usable on its own and gains no mandatory dependency on Open Kitty Design.
- A theme adapter depends on Doc Kitty's public theme contract.
- Each Open Kitty documentation site selects that theme.

## User Scenarios & Testing *(mandatory)*

### User Story 1 – A brand theme comes from its own package, by decision (Priority: P1)

A maintainer of an Open Kitty documentation site sets `theme: openKittyTheme`, imported from `@open-kitty/design`. A Doc Kitty decision record says this is how brand themes are meant to work. ADR-0011's "derived, not imported" stance no longer forbids it.

**Why this priority**: The other stories extend a contract whose direction is still undecided. Doc Kitty has to record the decision first (doc-kitty#533 item 4; Wayfinder names it as Doc Kitty's to make).

**Independent Test**: An ADR is Proposed in `docs/adr/` with the next free number. It amends ADR-0011 for brand themes, and it keeps the neutral default in the repo. It states that the toolkit never depends on a brand package. The Architect accepts or rejects it.

**Acceptance Scenarios**:

1. **Given** the ADR is merged as Proposed, **When** a reader opens ADR-0011, **Then** ADR-0011 points to the amending ADR. Its own text stays immutable apart from the status pointer the ADR practice allows.
2. **Given** the toolkit package, **When** its `dependencies` and `peerDependencies` are read, **Then** they name no brand package.

---

### User Story 2 – A theme declares its deck styling (Priority: P1)

A site with `theme: openKittyTheme` builds a `kind: Presentation` deck, and the deck uses the theme's tokens and deck sheet. The site has no deck route of its own that names the brand's files (#535).

**Why this priority**: It is the Operator's 26 Dec decision. Without it, a theme in its own package is not a single `theme:` option, and item 7 cannot land.

**Independent Test**: A theme that declares a deck sheet, resolved from the consumer as in #534, builds a deck whose HTML links the theme's deck token sheets before `dk-reveal-theme.css` and its look sheet after it. In-frame pages keep byte-identical chrome, as the golden chrome fixtures show.

**Acceptance Scenarios**:

1. **Given** a theme with a deck field and no site deck route (or the default route), **When** the site builds, **Then** each deck links the theme's deck token sheets before `dk-reveal-theme.css` and its look sheets after it, in layer order (default → brand → consumer).
2. **Given** a site route that passes `deckThemeCss` or `tokenCss` explicitly, **When** it builds, **Then** the explicit props win.
3. **Given** any theme, **When** in-frame pages are built, **Then** their chrome is byte-identical to the chrome before this change. The deck sheet stays route-isolated.
4. **Given** the Spec Kitty theme, **When** its `deck.css` moves onto the new field, **Then** the example site's deck route no longer imports theme files by name, and its decks render as before.

---

### User Story 3 – Persona pages work under any theme (Priority: P2)

A site that switches from the Spec Kitty theme to any other theme keeps the persona passport layout for `kind: Persona` pages. The other theme does not have to repeat the mapping (open-kitty-design#3).

**Why this priority**: Without it, the switch in item 7 loses a layout, and every brand theme would repeat a toolkit concern.

**Independent Test**: Under the neutral default, with no theme, a `kind: Persona` page renders with `Persona.astro`. A theme or consumer layer can still override the layout.

**Acceptance Scenarios**:

1. **Given** no theme and a `kind: Persona` page, **When** the site builds, **Then** the page uses the toolkit's Persona layout. That this is (or is not) a default is recorded in an ADR, which may share the US2 ADR.
2. **Given** a theme that maps `layouts.Persona` to another file, **When** the site builds, **Then** the theme's layout wins.

---

### User Story 4 – Diagram colours stay within the theme's tokens (Priority: P2)

A themed site renders PlantUML and Mermaid diagrams. No element falls back to the renderer's default colours (open-kitty-design#5).

**Why this priority**: The issue suspects a gap but has not shown one. The work is an audit first, with a contract change only if the audit finds one.

**Independent Test**: Representative PlantUML diagrams (class, sequence, activity, use case, component, state) and Mermaid diagrams (flowchart, sequence, class) are rendered through the toolkit's sentinel pipeline. Their SVGs are scanned for literal colours that are neither a sentinel nor a `var(--dk-diagram-*)`. The audit is recorded with its inputs and outputs.

**Acceptance Scenarios**:

1. **Given** the audit finds no escaping element, **When** it is recorded, **Then** the six tokens stand, and the record says so with the evidence.
2. **Given** the audit finds escaping elements, **When** the fix lands, **Then** the token set grows upstream in Doc Kitty: default values, sentinels and the rewrite. ADR-0090 or a new ADR records the change. The fix is not a PlantUML-specific override in a brand package, and a test asserts that no literal default colour remains.

---

### User Story 5 – The Spec Kitty theme is licence-clean, then retired (Priority: P2)

A consumer who uses or reads the Spec Kitty theme is not misled about font licences. A consumer has no prompt to self-host an All Rights Reserved font. The provenance of the theme's marks is recorded (#533). After item 7, the theme leaves the toolkit.

**Independent Test**: No file in the repo names `"Swansea"` in a font stack, the golden fixture included. The licence comment calls Falling Sky OFL-1.1. A provenance record sits beside the marks or in `NOTICE`.

**Acceptance Scenarios**:

1. **Given** `brand.css`, **When** it is read, **Then** the comment states Falling Sky is SIL OFL-1.1 and Swansea is All Rights Reserved and is not referenced.
2. **Given** `--dk-font-sans` and `--dk-font-display` in the theme, `deck.css`, `docs/architecture/theming-spec-kitty-brand.md` and the golden `css.txt`, **When** they are read, **Then** `"Swansea"` is absent.
3. **Given** `src/themes/spec-kitty/assets/`, **When** a reader looks for the marks' basis, **Then** a provenance record names their source and permission, or says plainly that the basis is unknown and the Operator holds the question.
4. **Given** both sites run on `openKittyTheme` (US6), **When** the retirement lands, **Then** `src/themes/spec-kitty/` and its export are removed. The version is a minor bump, and a migration guide says what replaces the theme.

---

### User Story 6 – Doc Kitty's own sites run on Open Kitty Design (Priority: P3, blocked)

`site/` and `example/` use `openKittyTheme` from `@open-kitty/design`. Only those two sites gain the dependency; `src/package.json` does not.

**Blocked until**:

- `@open-kitty/design` is published to GitHub Packages. That is the Operator's call.
- US1–US3 have landed, and a toolkit release carries US2 and US3.

**Independent Test**: Both sites build with `openKittyTheme`. Decks and Persona pages render themed. The toolkit's `package.json` names no `@open-kitty/design`, and the consumption test still passes with the package absent.

### Edge Cases

- A deck field names a specifier that resolves neither from the toolkit nor from the consumer. The build must say which theme and which specifier, as the favicon path does since #534, and not fail silently.
- A consumer layer sets the deck field to empty to switch a brand's deck sheet off. The merge semantics must allow it, or the ADR must say why it does not.
- A site has its own deck route and a theme with a deck field. Explicit props win. The ADR states whether the theme's sheets are also linked or replaced.
- With `diagrams: false`, the audit's assertions must not run against fences that were never rendered.
- In-frame chrome must stay byte-identical while the Spec Kitty theme still exists (golden fixtures) and after it is retired (fixtures move to the neutral or a test-only theme).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: An ADR, Proposed (never self-Accepted), amends ADR-0011 so that brand themes may be composed from external packages through the published `DocKittyTheme` contract. It keeps the neutral default in-repo and forbids a toolkit dependency on any brand package.
- **FR-002**: `DocKittyTheme` gains an optional deck-styling field, holding package specifiers resolved from the toolkit and then from the consumer root (#534's resolution). It is merged across default, brand and consumer layers.
- **FR-003**: The toolkit's deck path links the resolved theme's deck token sheets **before** `dk-reveal-theme.css`, and its deck look sheets **after** it (research D2). It never adds them to in-frame `customCss` or the page manifest. `DeckLayout`'s `deckThemeCss` and `tokenCss` stay as explicit overrides.
- **FR-004**: The ADR for FR-002/003 answers #535's open questions. One is whether the toolkit injects the deck route itself. The other is how in-frame chrome stays byte-identical.
- **FR-005**: The Spec Kitty theme's `deck.css` moves onto the new field, and the example site's deck route stops importing theme files by name.
- **FR-006**: The toolkit's base kind layouts (`BASE_KIND_LAYOUTS`, next to Hub and Specification) map `kind: Persona` to `Persona.astro`. The Persona page's neutral component rules move into the global component sheets. Without a mapping, a Persona page today has no title (research D4), unless the recorded decision rejects this. Brand and consumer layers can still override it.
- **FR-007**: A recorded audit of PlantUML and Mermaid output under the sentinel pipeline. Research D7 found escapes. The sentinel coverage is extended upstream (PlantUML `<style>` rules, pinned Mermaid variables, arrowhead recolour). New `--dk-diagram-*` tokens are added only where the ADR decides they are needed. A build-lane test asserts that no default literal colour remains.
- **FR-008**: The Spec Kitty theme's licence comment is corrected. `"Swansea"` is removed from every font stack, doc and golden fixture. The provenance of the theme's marks is recorded.
- **FR-009** *(blocked)*: `site/` and `example/` switch to `openKittyTheme`. `@open-kitty/design` is added to those packages only.
- **FR-010** *(blocked on FR-009)*: The Spec Kitty theme is removed from the toolkit in a minor release, with a migration guide.
- **FR-011**: Each user-visible change adds a changelog fragment, and each contract change updates `docs/architecture/theming.md`.

### Non-Functional Requirements

- **NFR-001**: In-frame chrome stays byte-identical. Of the golden chrome fixtures (`sidebar.html`, `page.html`, `css.txt`), only `css.txt` may change, and only for the Swansea removal (FR-008). Zero other bytes change.
- **NFR-002**: Decks themed through the deck field add zero bytes of deck CSS to any in-frame page. `assert-chrome-artifacts.mjs` checks this.
- **NFR-003**: The diagram guard finds 0 non-sentinel literal colours across the six PlantUML diagram types and the four Mermaid types, rendered with the pinned PlantUML jar and Mermaid version.
- **NFR-004**: The toolkit's `package.json` names 0 brand packages, and the consumption test passes with no brand package installed.

### Key Entities

- **DocKittyTheme**: the layered theme contract (ADR-0008/0011). This Mission adds a deck field and a default Persona layout.
- **Deck path**: `DeckLayout` and the deck route (ADR-0021/0022). This is where the theme's deck styling is linked.
- **Diagram tokens**: `--dk-diagram-*` and their sentinels (ADR-0090).

## Constraints

- **C-001**: The toolkit stays brand-neutral. `src/package.json` gains no brand dependency.
- **C-002**: In-frame chrome stays byte-identical. The golden chrome fixtures change only for the Swansea removal (FR-008).
- **C-003**: ADRs are proposed and the Architect accepts them. ADR files only, never the index row.
- **C-004**: Topic branches and draft PRs. The Doc Kitty & Design lander lands them, with the Operator's first-hand confirmation.
- **C-005**: Releases go to GitHub (Packages and Releases) only, and the Operator decides each tag.
- **C-006**: When a blocker would need compensating machinery, it goes back to the Operator as a question.

## Success Criteria *(mandatory)*

- **SC-001**: A site whose only theming input is `theme: <external brand theme>` gets themed in-frame pages, themed decks and the persona layout, with no site-owned deck route.
- **SC-002**: The golden chrome fixtures are unchanged except for the Swansea removal.
- **SC-003**: The diagram audit is recorded with its inputs, and any escaping element is covered by a token and a test.
- **SC-004**: No file outside `kitty-specs/` and `CHANGELOG.md` history references Swansea in a font stack.
- **SC-005**: After FR-009/010, both sites build on `openKittyTheme`, the toolkit has no brand theme, and the consumption test passes without `@open-kitty/design`.
