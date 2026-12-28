---
okf_version: "0.2"
title: Migrations
description: Version-to-version migration guides for adopters of the DocKitty toolkit.
doc_status: active
updated: 2026-12-20T00:00:00Z
type: Migration
kind: Hub
agent:
  priority: 0.7
---

# Migrations

One guide per toolkit release that asks adopters to change something. Each
lists the steps in order; the [changelog](../changelog/releases.md) has the full
before and after for every entry.

- [Command paths stay inside the project](./command-paths-stay-inside-the-project.md):
  from 0.10.0 every `dockitty-*` command refuses a path argument outside the
  project root. A site that runs its gates from `site/` on `../docs` adds
  `--root ..` to each of them.
- [The Markdown processor pin and the security overrides](./satteri-pin-and-security-overrides.md):
  a site with OpenAPI pages removes its `@astrojs/markdown-satteri` pin, and
  any site can copy the toolkit's pnpm override set for `css-what` and `katex`.
- [Table and footer wrappers, and the image helpers](./table-and-footer-wrappers.md):
  tables and the footer's link groups gain a wrapper, so `> table` and
  `+ table` selectors need `.dk-table-scroll`; two image helpers are replaced
  by `lookupDocImage`; an index page's OKF link names its README body.
- [Astro floor for the Vite advisory](./astro-floor-for-the-vite-advisory.md):
  `astro` 7.4.13 or later is required, so a site that meets the toolkit's
  peers cannot resolve a Vite release inside the critical dev-server advisory.
  Run `pnpm add astro@^7.4.13` on an older pnpm lockfile.
- [Print and PDF output](./print-and-pdf.md): `print: true` turns on the print
  layer, and the PDF feature reserves `/print/`, `/pdf/` and the `site` name.
  No setting is needed to upgrade.
- [Page chrome defaults](./page-chrome-defaults.md): the sidebar and metadata
  blocks start closed, hubs show cards first, and the footer and build gain
  machine-readable links. Two settings restore the old sidebar and blocks.
- [Keeping .html URLs when moving from DocFX](./legacy-html-urls.md): map
  every old `.html` URL to its new directory URL with `legacyHtmlRedirects`,
  and gate it in CI.
- [0.6.0 to 0.7.0](./0.6-to-0.7.md): fix the PlantUML service setups the
  include check now fails, and the OpenAPI changes — dotted labels refused,
  unreleased versions leave the sitemap and search, new agent entries and
  opt-in keys.
- [0.4.0 to 0.5.0](./0.4-to-0.5.md): add `kind` to every page, or relax it
  in the charter.
- [0.3 to 0.4](./0.3-to-0.4.md): move to Astro 7, Starlight 0.42 and Node
  22.22, regenerate generated pages, and update scenarios API clients.
