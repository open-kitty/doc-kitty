---
title: "ADR-0103: Retire the bundled Spec Kitty theme"
description: The toolkit's own site takes the Open Kitty theme from its package, the example goes neutral, and the Spec Kitty theme leaves the toolkit in a breaking release.
doc_status: active
updated: 2027-01-01T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0008-swappable-theme-layer
  - adr/0011-theme-slot-surface-and-per-kind-layouts
  - adr/0022-reveal-integration-and-token-theme
  - architecture/theming
---

# ADR-0103: Retire the bundled Spec Kitty theme

## Status

Accepted (2027-01-01).

The Operator approved the direction on 27 December 2026
([#539](https://github.com/open-kitty/doc-kitty/issues/539), ruling D2): decisions
1, 2 and 5 below, and that Doc Kitty stays fully useful without Open Kitty branding.
Decisions 3, 4 and 6 and the order of work were new in this record. The Operator accepted
it as a whole on 1 January 2027.

## Context

The toolkit ships a second theme, `themes/spec-kitty`. Its colours, type and motifs are
transcribed from the `spec-kitty-design` brand guide. Open Kitty has no licence or
approval for that material, and the Operator ruled on 26 December 2026 that it goes. The
logo is exempt.

`@open-kitty/design` now holds an Open Kitty theme built on the public theme contract
([ADR-0008](./0008-swappable-theme-layer.md),
[ADR-0011](./0011-theme-slot-surface-and-per-kind-layouts.md)). Wayfinder, Charter and
Events already use it.

The bundled theme cannot simply be deleted. Parts of the toolkit depend on it:

| What | Depends on the theme for |
|---|---|
| Pages with `kind: Persona` | Their layout, and so their title ([#621](https://github.com/open-kitty/doc-kitty/issues/621)) |
| The related, reference and "on this page" blocks | The `RelatedCard` and `ReferenceItem` components, and all their styles |
| The audience block, the labels on metadata blocks and the Persona card, the page-format links in the footer | Their styles |
| The example's slide decks | `tokens.css` and `deck.css`, imported by name |
| `assert:chrome`, several tests, and the test and consumption fixtures | The theme as the branded case under test |
| Consumers who import `themes/spec-kitty` | The export itself |

A trial on `main` at `6a928e42`, with `site/` on `@open-kitty/design` 0.3.0 and
`example/` on the default theme, showed:

- both sites build, and `site/` passes its diagram, artifact and link checks;
- four Persona pages of the example lose their title. Registering the layout in the
  default theme fixes them;
- `assert:chrome` then fails, because it expects the Spec Kitty share image.

## Decision

1. **`site/` uses `openKittyTheme` from `@open-kitty/design`.** Only the private `site`
   package depends on it. `@open-kitty/doc-toolkit` does not, not even as an optional
   peer.
2. **`example/` uses the default theme.** It then shows what a consumer gets without a
   brand.
3. **What every site needs moves out of the theme first.** The Persona layout becomes one
   of the toolkit's base layouts, beside `Hub` and `Specification`. `RelatedCard`,
   `ReferenceItem`, the parts they use and their styles move to the toolkit's own
   components, written with neutral `--dk-*` tokens. So do the styles of the audience
   block, the labels and the page-format links. No transcribed value moves with them.
4. **`site/` pins the design package to the Git commit of a release tag,** as
   `github:open-kitty/open-kitty-design#<commit>`. GitHub Packages needs a token for
   every install, and this repository's contributors and CI need none today. The
   lockfile records the archive's integrity hash.
5. **`themes/spec-kitty` is removed in a breaking release,** with a page under
   `docs/migrations/`. A consumer moves to `@open-kitty/design`, to their own theme, or
   to a copy of the old files that they maintain themselves. There is no alias from the
   old name to a new look.
6. **The branded test case becomes a small invented theme** in the test fixtures. Tests
   then cover the theme contract without any real brand's values.

### Order of work

Each step is its own pull request and leaves `main` releasable.

1. Fix Persona pages on every theme (#621).
2. Move the shared components and their styles into the toolkit.
3. Move `site/` to the Open Kitty theme.
4. Move `example/`, its decks, `assert:chrome`, the tests and the fixtures off the Spec Kitty
   theme. Mark the theme as deprecated in the documentation and changelog, and change the
   guides that teach extending it.
5. Remove the theme, with the migration page, in the breaking release.

Steps 1 to 4 break no consumer's build: the theme's files stay where they are until
step 5. Step 2 changes how these blocks look on a site without a brand theme, so it
needs a changelog entry.

## Consequences

### Positive

- The transcribed brand values leave the toolkit.
- A site without a brand theme gets complete pages, and CI builds one on every pull
  request. That gap hid #621.
- The toolkit's own site becomes a consumer of a theme in a separate package.

### Negative

- Consumers of `themes/spec-kitty` have to act before they take the breaking release.
- The visual baselines of the example change once, in step 4.
- A new design release reaches `site/` only when someone raises the commit.

### Risks

- The design package states which Doc Kitty versions it supports, while `site/` builds
  with the unreleased toolkit. A change to the theme contract can break `site/` before the
  design package has caught up. That is an early warning, and the pin keeps the fix in
  our hands.
- The example's decks follow a theme only through imports by name
  ([ADR-0022](./0022-reveal-integration-and-token-theme.md)). In step 4 they fall back to
  the neutral deck style. Letting a theme style its decks is
  [#535](https://github.com/open-kitty/doc-kitty/issues/535), and is not needed here.

## Alternatives considered

### Replace the values and keep the export name

Consumers would not need to act, but their site would change its look and brand without
warning, under a name that no longer fits.

### Move the Open Kitty theme into the toolkit

One package to install, but it ties a brand to a toolkit that has to stay neutral, and it
puts brand releases on the toolkit's schedule.

### Install the design package from GitHub Packages

It gives normal version ranges. It also means every contributor needs a token and every CI
job that installs needs registry access. If the package gets a release download, as the
toolkit has, that would be a better source than a Git commit.

### Remove the theme at once

It would end the licence problem soonest, and break the related and reference blocks and
every consumer of the export in the same release.

## References

- [#539](https://github.com/open-kitty/doc-kitty/issues/539): the task and the ruling.
- [`@open-kitty/design`](https://github.com/open-kitty/open-kitty-design): the Open Kitty
  theme.
- [Theming and chrome](../architecture/theming.md): the theme contract.
