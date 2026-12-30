---
section: Changed
---

- **The build warns when a theme fills a slot that nothing renders (#597).** A theme
  could fill `dk:toc` or `dk:pagination`: the name was accepted, and the component
  silently never appeared. The warning names each such slot and lists the ones that
  are rendered. It also covers `dk:audience`, `dk:related` and
  `dk:external-references`, which DocKitty draws itself and a theme styles with CSS.
