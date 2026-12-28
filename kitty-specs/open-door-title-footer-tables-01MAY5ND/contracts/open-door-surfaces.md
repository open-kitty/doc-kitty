# Contract: Open Door surfaces as shipped (§2.10 with the §2.11 amendments)

The cross-repository contract Open Kitty Design and open-kitty.github.io build
against. The decisions behind it are in ADR-0097, ADR-0098 and ADR-0099.

## Title backdrop (#562)

- Frontmatter: `title_backdrop: true | { src, alt?, position? }`; absent = plain.
  `src` is page-relative, below `docsDir`. `position` is an `object-position`
  made of keywords, lengths and percentages.
- Default art: `assets.titleBackdrop`, an importable path (a package specifier
  or an absolute file). `true` with none configured renders plain and warns.
- Markup:

  ```html
  <header class="dk-title dk-title--backdrop" data-dk-title-backdrop="page|default">
    <div class="dk-title__art"><img class="dk-title__img" alt …></div>
    <div class="dk-title__body"><h1 id="_top">…</h1><div class="dk-metadata-band" data-dk-slot="dk:metadata-band">…</div></div>
  </header>
  <div class="dk-page-hero" data-dk-slot="dk:page-hero">…</div>
  ```

- Container `dk-title` (inline-size). Overlay from 30rem; below that, a 3:1
  crop (at most 10rem) above the text.
- Tokens:
  - `--dk-title-backdrop-scrim`: the `background` of the body;
  - `--dk-title-backdrop-fg`: the `color` of the body, its H1, the date and
    the description;
  - `--dk-title-backdrop-min-height`;
  - `--dk-title-backdrop-radius`.
- The solid fallback is `#2a2d33` on `.dk-title__art`.
- The backdrop is not a share image. Plain pages are unchanged.

## Footer (#563)

- `section.dk-machine-data` holds both navs.
- `nav.dk-machine-links[aria-labelledby=dk-machine-data-site]` and
  `nav.dk-page-formats[aria-labelledby=dk-machine-data-page]` each start with
  `h2.dk-machine-data__heading`.
- Options: `footer.machineEntryPoints.label` (or `false`) and
  `footer.pageFormats.label`.
- `a.dk-pill.dk-pill--neutral` is unchanged on page formats; the site links
  are plain `<a>`.

## Tables (#564)

- Every Markdown table sits in
  `div.dk-table-scroll[role=region][tabindex=0][aria-label]`, the container
  `dk-table` and the only scroller.
- Marker: `<!-- dk-table: stack -->` (in MDX, `{/* dk-table: stack */}`).
- A marked table gets `table.dk-table--stack`, `data-label` on its body cells,
  and ARIA table roles.
- Stacked below `--dk-table-stack-below` (default `40rem`). The build reads it
  from the merged `tokens`, a brand's included.
- Doc Kitty emits the whole stacked state. The label's tokens are
  `--dk-table-stack-label-color` and `--dk-table-stack-label-weight`; the theme
  hook is `.dk-table--stack :is(td, th)[data-label]::before`.

## OKF page link (#565)

An index page with a README body links `<id>.md`; a body-less index links its
`index.md` listing.
