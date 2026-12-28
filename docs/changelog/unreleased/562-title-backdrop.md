---
section: Added
---
- **A page can open on chapter art behind its title (#562).** Before, the only
  art at the top of a page was `hero_image`, a figure above the title that is
  also the share image. Now `title_backdrop: true` takes the site's default art
  (`assets.titleBackdrop`), and `title_backdrop: {src, alt?, position?}` names
  the page's own art. The live H1 and metadata band sit over it, on a neutral
  scrim, in `header.dk-title.dk-title--backdrop`. On a narrow screen the art is
  a crop above the title. The art is decorative unless `alt` is given, is never
  the share image, and prints as a plain title. Pages without the field are
  unchanged. Themes style the `dk-title*` classes and the
  `--dk-title-backdrop-*` tokens. See
  [ADR-0097](docs/adr/0097-optional-title-backdrop.md).
