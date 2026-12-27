---
title: "ADR-0095: The page frame is full width by default again"
description: --dk-width-frame defaults to 100% again, so the layout follows Starlight's own at every width; one line keeps the former 120rem cap. Supersedes ADR-0064.
doc_status: active
updated: 2026-12-27T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0064-default-frame-cap
  - adr/0045-frame-width-token
  - adr/0066-sidebar-tint-bleeds-past-the-frame
  - architecture/theming
  - architecture/collapsible-toc-rail
  - guides/consumer-setup
---

# ADR-0095: The page frame is full width by default again

## Status

Proposed (2026-12-27). Drafted on the Architect's ruling, given first-hand in
the Custodian Lab lander's session (`session_01E5wJU8tSDcj5XFeug4UgvZ`) on
27 December 2026. It stays Proposed until the Architect accepts it.

Supersedes [ADR-0064](./0064-default-frame-cap.md), which made `120rem` the
default of `--dk-width-frame`. Restores the full-width default that ADR-0064
took from [ADR-0045](./0045-frame-width-token.md) decision 1, and the `100%`
default value of its decisions 2 and 3. The rest of ADR-0045 and all of
[ADR-0066](./0066-sidebar-tint-bleeds-past-the-frame.md) are unchanged. They
describe how the chrome follows a frame that is capped, and they still apply
to any cap a site sets.

## Context

ADR-0064 capped the frame at 120rem (1920px), centred, from 0.5.0. Up to a
1920px viewport that changes nothing. On a wider viewport the frame has a gutter
on each side: 40px at 2000px and 320px at 2560px. The header bar and the sidebar
tint still run to the viewport edges (ADR-0045, ADR-0066), and the "On this
page" rail and its collapse toggle end at the frame's end edge.

On 27 December the Operator looked at the Open Kitty sites on a wide screen and
reported the layout as broken. The frame looked like a fixed max-width container
fighting Starlight's own full-width layout. The navigation column sat a gutter
in from the edge under an edge-to-edge header, with empty bands beside it and
beyond the rail, and the rail's collapse toggle looked stray. It was measured
with Playwright at 1280, 1600, 1920, 2000 and 2560px, on three themed sites and
on this repository's own docs and example sites, which have no theme. All five
gave the same geometry, so the cause is this toolkit's default and not a theme.
Injecting `:root { --dk-width-frame: 100% }` into the live pages gave
Starlight's own layout at every width. At 1920px and narrower it matched the
capped page pixel for pixel.

ADR-0064 records the trade-off. Uncapped, a rail page at 2560px has 512px of
space on each side of the column, and the eye and pointer travel further
between the navigation and the text. Capped, the layout shows the gutters
described above. The Architect ruled that the full-width layout is the better
default, with the cap kept as something a site opts into. He chose option A,
"Supersede ADR-0064 in Doc Kitty", of the diagnosis put to him. That diagnosis
is not in this repository or in the pull request. The ruling was given
first-hand in the Custodian Lab lander's session
(`session_01E5wJU8tSDcj5XFeug4UgvZ`) on 27 December 2026.

## Decision

1. **`--dk-width-frame` defaults to `100%`.** The frame spans the viewport at
   every width, so the sidebar sits at the start edge, the rail and its toggle
   at the end edge, and the header content lines up with both. This is
   Starlight's own geometry.
2. **The `@property` registration's initial value is `100%`.** An invalid
   value therefore gives the default layout, as before. A percentage is
   computationally independent, so the initial value and the token default can
   be written the same way. ADR-0064 needed `1920px` only because `120rem` is
   not.
3. **A site keeps the former cap with one line:**

   ```css
   :root { --dk-width-frame: 120rem; }
   ```

   Any other length or percentage still caps the frame as ADR-0045 describes.
4. **ADR-0064 is superseded.** ADR-0045 and ADR-0066 stand as written.

## Consequences

### Positive

- The layout follows Starlight's responsive behaviour at every width, with no
  empty bands and the header aligned to the sidebar and the rail.
- Layouts at 1920px and narrower do not change: 120rem was the viewport or
  wider there.

### Negative

- On a viewport wider than 1920px the navigation and the text are further
  apart again: 512px beside the column on a rail page at 2560px, against 192px
  under the cap.
- It is a visual change for every consumer whose readers have a viewport wider
  than 1920px, just as ADR-0064 was. It ships in a 0.x minor release with a
  changelog line that gives the opt-in above.

### Risks

- A site that liked the cap and relied on the default changes on upgrade. The
  changelog line and the consumer guide give the one-line opt-in.
- The layout-geometry guards that pinned the capped default at 2560px now pin
  the full-width default there. The capped geometry stays covered by explicit
  `120rem` cases, so a regression in how the chrome follows a cap is still
  caught.

## Alternatives considered

### Keep ADR-0064 and opt the Open Kitty theme out

`@open-kitty/design` could set `--dk-width-frame: 100%` in its token sheet,
which is the opt-out ADR-0064 documents. Not chosen. The behaviour reported as
broken is this toolkit's default and shows on its own unthemed sites, so the
fix belongs here and not in one theme.

### A wider default cap

A cap such as 160rem would only move the threshold at which the gutters
appear. It would not give the full-width behaviour the ruling asks for.

## References

- [ADR-0064](./0064-default-frame-cap.md), the superseded 120rem default.
- [ADR-0045](./0045-frame-width-token.md), the frame-width token.
- [ADR-0066](./0066-sidebar-tint-bleeds-past-the-frame.md), the sidebar tint
  past a capped frame.
- [Cap the page width](../guides/consumer-setup.md#cap-the-page-width), the
  consumer reference.
