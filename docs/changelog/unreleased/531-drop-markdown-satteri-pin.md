---
section: Changed
---

- **A site with OpenAPI pages no longer pins `@astrojs/markdown-satteri`
  (#531).** Before, the toolkit pinned the renderer's Markdown processor to
  0.4.4 exactly, while astro 7.4.13 depends on `^0.4.10`, so a site that
  followed the pin installed two copies, and the reference pages rendered with
  a different one from the rest of the site. Now the toolkit pins only
  `starlight-openapi`, whose peer is served by the copy astro and Starlight
  bring, and the build no longer warns about the processor's version. A site
  that pinned it runs `pnpm remove @astrojs/markdown-satteri` and then
  `pnpm dedupe`, so the lockfile drops the old copy. See
  [the migration note](docs/migrations/satteri-pin-and-security-overrides.md).
