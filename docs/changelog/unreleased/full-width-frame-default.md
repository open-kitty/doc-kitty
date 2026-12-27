---
section: Breaking
---

- **The page frame is full width by default again.** Before, from 0.5.0, the
  frame was capped at 120rem (1920px) and centred. On a wider screen that left
  a gutter on each side, with the header and the sidebar tint running to the
  edges and the "On this page" rail and its toggle ending at the frame's edge.
  Now `--dk-width-frame` defaults to `100%`, and so does its registered initial
  value, so the layout follows Starlight's own at every width. Layouts at
  1920px and narrower are unchanged. **To keep the cap:**
  `:root { --dk-width-frame: 120rem; }`. See
  [ADR-0095](docs/adr/0095-full-width-frame-default.md).
