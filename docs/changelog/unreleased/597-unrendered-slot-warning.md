---
section: Changed
---

- **The build warns when a theme fills a slot that nothing renders (#597).** A theme
  could fill a slot such as `dk:toc` or `dk:pagination`: the name was accepted, and
  the component silently never appeared. Now the warning names each such slot. Only
  `dk:head`, `dk:site-header`, `dk:site-footer`, `dk:page-hero` and
  `dk:metadata-band` are rendered. DocKitty draws `dk:audience`, `dk:related` and
  `dk:external-references` itself, and a theme styles them with CSS. See
  [The slot surface](docs/architecture/theming.md#the-slot-surface).
