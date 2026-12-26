---
title: "ADR-0094: Compose brand themes from external packages"
description: A brand theme may live in its own package and reach Doc Kitty only through the published theme contract; the toolkit never depends on a brand package.
doc_status: active
updated: 2026-12-26T00:00:00Z
type: ADR
kind: ADR
authors:
  - human:stijn
related:
  - adr/0008-swappable-theme-layer
  - adr/0011-theme-slot-surface-and-per-kind-layouts
  - architecture/theming
---

# ADR-0094: Compose brand themes from external packages

## Status

Proposed. Amends [ADR-0011](./0011-theme-slot-surface-and-per-kind-layouts.md),
decision 5 ("the Spec Kitty brand theme is self-contained … derived, not
imported"), for brand themes. Once this ADR is accepted, ADR-0011 gains an
"Amended by" line pointing here.

## Context

ADR-0008 made theme and chrome a swappable, layered concern
(default → brand → consumer). ADR-0011 gave that layer its slot surface and
per-kind layouts. It also decided that the first brand theme, Spec Kitty, would
be **derived, not imported**: its values were copied into
`src/themes/spec-kitty/`, and the toolkit took no dependency on the design
repository they came from. The reason was to keep the toolkit standalone, at
the cost of syncing brand values by hand.

Three things have changed since then:

- **Open Kitty has its own identity package.** `@open-kitty/design`
  (open-kitty/open-kitty-design) holds Open Kitty's tokens, OFL typefaces, marks,
  guidance and a Doc Kitty theme overlay. Its
  [ADR-0001](https://github.com/open-kitty/open-kitty-design/blob/main/docs/adr/0001-ship-the-identity-as-an-overlay-package.md)
  takes Doc Kitty as an optional peer and states that Doc Kitty never depends on
  it. Wayfinder's ecosystem portfolio endorses this direction: Doc Kitty stays
  usable on its own, and each Open Kitty documentation site composes Doc Kitty
  with Open Kitty Design.
- **Copying a brand into the toolkit spreads its licensing problems.** #533
  found that the Spec Kitty theme names an All Rights Reserved typeface
  (Swansea) in its font stacks, misstates Falling Sky's licence, and records no
  basis for its marks. A brand kept in its own package carries its own notices
  and provenance with the material.
- **The contract can now carry a theme from outside.** Since #534, the toolkit
  exports `DocKittyTheme` and `DocKittyAssets` from
  `@open-kitty/doc-toolkit/config`, and it resolves a theme's favicon from the
  consumer's project root as well as from its own package.

Doc Kitty still has to decide this for itself (doc-kitty#533 item 4).

## Decision

1. **A brand theme may live in its own package.** It reaches Doc Kitty only
   through the published contract: the `DocKittyTheme` and `DocKittyAssets`
   types from `@open-kitty/doc-toolkit/config`, `--dk-*` tokens, and package
   specifiers that the toolkit resolves from itself and then from the consumer's
   root. A site selects it with `theme:` in `defineDocKittyIntegrations`.
2. **The toolkit never depends on a brand package.** `@open-kitty/doc-toolkit`
   names no brand package in `dependencies`, `peerDependencies` or
   `optionalDependencies`. The brand package depends on the toolkit, as a peer.
   Only the site that selects a brand theme installs it.
3. **The neutral default stays in the toolkit.** The default layer, its token
   sheet and its component sheets ship with the toolkit. With no `theme:`, a site
   builds and renders without any brand package installed.
4. **A brand theme in its own package owns its material.** Its fonts, marks,
   notices and provenance travel with that package. The toolkit carries none of
   them.
5. **Gaps go into the contract, not into the brand.** When an external brand
   theme cannot express something a built-in theme can, the fix is an addition
   to the published contract, recorded in an ADR. It is not a toolkit-internal
   import, and the brand package does not work around it. #534 was the first such
   gap. Deck styling (#535) is the next.
6. **ADR-0011's "derived, not imported" no longer binds brand themes.** It
   remains the record of why the Spec Kitty theme was built in the repo. That
   theme stays until Doc Kitty's own sites run on the Open Kitty theme. It is
   then retired in a minor release, with a migration guide. The Operator decided
   this on 2026-12-26.

## Consequences

### Positive

- A brand changes on its own release cycle, with no toolkit release, and no
  values are synced by hand.
- The toolkit no longer carries brand material, so it is not exposed to that
  material's licence and provenance questions.
- Every brand theme uses the same contract, which shows where the contract is
  incomplete.

### Negative

- A site that uses a brand theme installs two packages and keeps their versions
  compatible. The brand package's peer range on the toolkit becomes a real
  constraint.
- A contract gap blocks an external brand until a toolkit release fills it. A
  built-in theme could reach into internals to work around it.

### Risks

- **Version skew.** A brand package built against a newer contract than the
  site's toolkit could pass `astro check` and still miss a field at build time.
  The brand package's peer floor is the guard: it must name the first toolkit
  version that carries every contract field it uses.
- **Resolution under strict installs.** Resolving from the consumer's root
  depends on the brand package being a direct dependency of the site. A brand
  installed only transitively may not resolve under pnpm's strict layout. The
  build warns and names the specifier, as the favicon path does since #534.

## Alternatives considered

### Keep deriving brand themes into the toolkit

Rejected. Every brand would ship inside the toolkit, along with its licences and
provenance (#533), and would release on the toolkit's cycle. It is also the
opposite of the dependency direction Wayfinder endorses.

### Make the toolkit depend on `@open-kitty/design`, optionally or by default

Rejected. It ties the neutral framework to one brand, reverses the dependency
direction, and makes the "no brand installed" build a configuration to maintain
rather than the default.

### Let each site hand-wire the brand's files

Rejected as the general mechanism. A site-owned deck route that imports the
brand's sheets by name works, but it turns a theme into a list of files every
site must name. It stays available as an explicit override.

## References

- [ADR-0008](./0008-swappable-theme-layer.md),
  [ADR-0011](./0011-theme-slot-surface-and-per-kind-layouts.md).
- [Theming and chrome](../architecture/theming.md), "A theme in its own package".
- doc-kitty#533 (licence findings and item 4), #534 (contract exports and
  consumer-root resolution), #535 (deck styling).
- open-kitty/open-kitty-design ADR-0001.
