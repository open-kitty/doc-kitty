---
title: "ADR-0097: An optional title backdrop behind the live page title"
description: A page may opt into decorative chapter art behind its live H1 and band, from the page or a site or theme default. Plain titles are unchanged; the art is never shared.
doc_status: active
updated: 2026-12-28T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0009-finalize-metadata-contract
  - adr/0011-theme-slot-surface-and-per-kind-layouts
  - adr/0053-reading-width
  - architecture/theming
---

# ADR-0097: An optional title backdrop behind the live page title

## Status

Accepted (2026-12-28). It implements the Operator's ruling D1 of
28 December 2026 in Operation Open Door: chapter openers are a Doc Kitty
capability, not a site-local slot (#562).
Accepted by the Architect, given first-hand in the Custodian Lab lander's session
(`session_01E5wJU8tSDcj5XFeug4UgvZ`) on 28 December 2026, as the pull request
landed ("Accept all three").

## Context

Open Kitty's site wants chapter openers: a page title set over a piece of art.
Wayfinder, the Open Kitty Design site and this repository's own site can use
the same thing. Before this decision, Doc Kitty offered two ways to show art at
the top of a page, and neither fits:

- `hero_image {src, alt}` is a bordered figure **above** the H1. Its `alt` is
  required, and it doubles as the page's share image (the share chain is
  `social_thumb → hero_image → theme socialImage → toolkit default`). Chapter
  art is decorative, about 3:1, and would make a poor 1200×630 share card.
- A theme can replace the `dk:page-hero` slot body (ADR-0011) and lay CSS over
  the title. That works for one site (the qualification spike did it), but each
  site copies it, the replaced slot drops `hero_image`, and a design package
  cannot ship the component.

Starlight's own `hero` frontmatter is no answer either: it replaces the whole
title carrier, so the metadata band, the draft notice and the print layer
disappear from the page.

## Decision

1. **Frontmatter.** `title_backdrop` is optional:
   - absent: a plain title, as before;
   - `true`: the site or theme default art;
   - `{src, alt?, position?}`: the page's own art. `src` is relative to the
     page and resolves like `hero_image`, through the docs image table (#561).
     `alt` makes the image informative; without it the image is decorative (an
     empty `alt`, which Astro writes as a bare `alt` attribute, the same as
     `alt=""`). `position` is a CSS `object-position` made of keywords, lengths
     and percentages; anything else is dropped with a warning.

   The build schema and the frontmatter gate both accept it, and both reject
   `false` and unknown keys.
2. **Default art.** `assets.titleBackdrop` is a theme asset: an importable
   path, merged per key like `socialImage` and statically imported only when
   set. A site sets it by layering over its theme (`{extends: theme, assets:
   {titleBackdrop}}`). No theme the toolkit ships sets one (see #539).
3. **Markup.** On a backdrop page, the `PageTitle` carrier wraps the live
   title in:

   ```html
   <header class="dk-title dk-title--backdrop" data-dk-title-backdrop="page|default">
     <div class="dk-title__art"><img class="dk-title__img" alt="" …></div>
     <div class="dk-title__body">
       <!-- <h1 id="_top">, then the dk:metadata-band host -->
     </div>
   </header>
   <!-- the dk:page-hero host, right after the header -->
   ```

   The `dk:page-hero` host follows the header rather than sitting in its body.
   A `hero_image` figure is content, and laid over the art it would sit inside
   the opener's plaque. The frontmatter gate notes the combination, without
   failing it. A page without a backdrop renders exactly the markup it did
   before. There is still one H1, `_top` is still its id, and the band is still
   inside Pagefind's body. A theme's slot components still render in their
   hosts. A Persona page has no title block, so it ignores the field.
4. **Neutral rendering.** Doc Kitty owns the layout and every rule that
   readability depends on; a theme supplies tokens and decoration. The header is
   a grid and the size container `dk-title` (`container: dk-title /
   inline-size`).
   - **Wide** (`@container dk-title (min-width: 30rem)`): the art and the body
     share one grid cell. The art fills the block and is cropped to it. The
     block's height comes from the text and the minimum, never from the art's
     own ratio.
   - **Narrower:** the art is a compact 3:1 crop of at most 10rem above the
     text, and the text keeps the page's own colours.
   - **Print:** a plain title.

   The switch is a fixed container width, low enough for a narrow reading
   column such as 33rem. Four custom properties carry the look, each with one
   value in both colour modes:
   - `--dk-title-backdrop-scrim` is the `background` of `.dk-title__body` in
     the wide layout, so it takes any background value, a gradient included.
     Default `rgb(0 0 0 / 0.62)`.
   - `--dk-title-backdrop-fg` is the `color` of `.dk-title__body`, and is set on
     its H1, `.dk-band__updated` and `.dk-band__desc`. The status pill keeps its
     own colours. Default `#fff`.
   - `--dk-title-backdrop-min-height`: default `16rem`.
   - `--dk-title-backdrop-radius`: the large radius.

   A solid neutral (`#2a2d33`, the `background-color` of `.dk-title__art`) sits
   behind the image, so the scrim always has something dark under it. White
   over the default scrim, even over a pure-white pixel, is about 6.2:1.
5. **Not a share image.** The backdrop is outside the share-image chain.
   `hero_image` is unchanged.
6. **Failures are soft.** `true` with no default configured, a `src` that does
   not resolve, or a `src` that is not page-relative renders a plain title.
   Each logs one `[dk:title-backdrop]` warning naming the page.
7. **No registry.** Pages opt in through their own frontmatter. Doc Kitty keeps
   no list of page names, and a site's choice of pages is its content.

## Consequences

### Positive

- One capability serves every consumer, and `hero_image` keeps working
  alongside it.
- Themes style stable classes and tokens. Open Kitty Design builds its chapter
  treatment on them (open-kitty-design#15).
- Search, the skip link and screen readers see the same title as on a plain
  page.

### Negative

- A new frontmatter field and theme asset to document and keep in parity.
- The narrow and wide layouts switch at a fixed 30rem container width. A theme
  can restyle both, but it cannot move the switch without its own CSS.

### Risks

- Art with busy detail behind the text is softened only by the scrim. A theme
  that lowers the scrim's opacity must check contrast again on real art.
- `docsDir` is resolved against the working folder, as everywhere in the
  toolkit, and page paths against the Astro root. A build started from another
  folder with `--root` resolves art from the wrong tree, and warns for each
  page.

## Alternatives considered

### Route 0: a site-local slot and CSS

The qualification spike. It is site-local, it drops `hero_image`, and a design
package cannot ship it. It remains possible for a site that wants something
else.

### Route 2: `hero_image` with a presentation flag

This turns 3:1 chapter art into a share card through the fallback chain. It
forces alt text on decorative art, and it changes behaviour for current
`hero_image` users.

### Starlight's `hero`

It replaces the title carrier, and with it the band, the draft notice and the
print layer.

## References

- Issue #562.
- Operation Open Door grounding, §2.2 and the §2.10 contract
  (`open-kitty/open-kitty.github.io@op/open-door-grounding`).
- Issue #561: image resolution for any `docsDir`.
