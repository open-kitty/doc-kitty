---
section: Fixed
---
- **Hero, share and Persona images appear on sites whose docs are not in `docs/` (#561).**
  Before, `hero_image`, `social_thumb` and a Persona's avatar were looked up
  with a literal `/docs/**` glob. A site whose `docsDir` sits outside the Astro
  project (`../docs`, as this repository's own site has it) or in a dot folder
  (`.build/docs`) silently got no hero, the site-default share image and no
  avatar. Now a generated image table follows `docsDir` wherever it is. Such
  sites may see these images for the first time. An image that is not there
  logs one `[dk:image]` warning, naming the page and the path. Symlinked art is
  followed. Dot folders inside the tree are skipped, as before. Two exported
  helpers of `components/slots/image-paths.ts`, `resolveColocatedKey` and
  `matchGlobKey`, are replaced by `lookupDocImage`.
