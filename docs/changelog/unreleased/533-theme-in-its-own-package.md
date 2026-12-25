---
section: Added
---
- **A theme can live in its own package (#533).** Before, a theme kept outside
  the toolkit could not name `DocKittyTheme` without reaching into toolkit
  internals, and its `assets.favicon` package specifier did not resolve, because
  the toolkit looked it up only from its own package: the build warned and the
  favicon 404'd. Now `@open-kitty/doc-toolkit/config` exports the
  `DocKittyTheme` and `DocKittyAssets` types, and a favicon specifier is also
  resolved from the consumer's project root. See
  [Theming and chrome](docs/architecture/theming.md#a-theme-in-its-own-package).
