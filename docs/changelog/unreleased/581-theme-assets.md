---
section: Added
---

- **A theme in its own package gets the logo in its footer, font preloading and
  heading sizes (#581).** Before, a `dk:site-footer` component did not receive the
  theme's logo, a theme could not preload its own font files, and headings
  followed the general type scale. Now the footer component has a `logo` prop,
  `assets.preloadFonts` preloads the listed files at their built URLs, and
  `--dk-text-h1` to `--dk-text-h5` size the headings. Themes that use none of these
  are unchanged. See
  [Theming and chrome](docs/architecture/theming.md#a-theme-in-its-own-package).
