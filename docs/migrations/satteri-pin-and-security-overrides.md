---
title: The Markdown processor pin and the security overrides
description: A site with OpenAPI pages drops its own @astrojs/markdown-satteri pin, and any site can copy the toolkit's pnpm override set for css-what and katex.
doc_status: active
updated: 2026-12-27T00:00:00Z
type: Migration
kind: How-To
authors:
  - process:claude-code
tags: [migration, security, dependencies, openapi]
related:
  - guides/consumer-setup
  - guides/openapi-reference
---

# The Markdown processor pin and the security overrides

Two changes to what a site installs. Neither is required to upgrade: a site that
changes nothing builds as before.

## Drop your `@astrojs/markdown-satteri` pin

The toolkit no longer pins `@astrojs/markdown-satteri` as an optional add-on. It
pinned 0.4.4 exactly, while astro 7.4.13 depends on `^0.4.10`, so a site that
followed the pin installed a second copy next to astro's. The OpenAPI reference
pages then rendered with a different Markdown processor from the rest of the
site.

If your site sets `openapi`, remove the pin and keep `starlight-openapi`, then
dedupe, so the lockfile drops the old copy:

```sh
pnpm remove @astrojs/markdown-satteri
pnpm dedupe
```

`starlight-openapi` is then served the copy astro and Starlight already bring.
The build no longer warns about the processor's version. With npm, see
[the OpenAPI guide](../guides/openapi-reference.md#1-install-the-optional-add-on).

## Copy the security override set

Some advisories sit in packages that svgo and mermaid pull in, and their fix is
outside the range those parents accept. The toolkit now maintains one pnpm
override set for them, and builds its own sites with it. Copy the block in
[Security overrides](../guides/consumer-setup.md#security-overrides) into your
`pnpm-workspace.yaml`, then run `pnpm install`. If you carried overrides of your
own for `semver`, `vite`, `css-what` or `katex`, compare them with that block:

- `semver` and `vite` need no override. Their fixes are inside their parents'
  ranges, so a refreshed lockfile (`pnpm update`) resolves them.
- `css-what` and `katex` take the toolkit's entries. Replace yours with them, so
  a later toolkit release that changes the set is one block to copy again. With
  npm, use the unscoped names the guide shows; if your site depends on `katex`
  itself, the guide says how to keep npm from refusing the override.
