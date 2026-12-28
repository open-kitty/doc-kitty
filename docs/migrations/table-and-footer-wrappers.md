---
title: Table and footer wrappers, and the image helpers
description: What a site's own CSS and code must change for the Open Door release, where tables and footer groups gain a wrapper and two image helpers go.
doc_status: active
updated: 2026-12-28T00:00:00Z
type: Migration
kind: How-To
authors:
  - process:doc-kitty
tags: [migration, tables, footer, images, okf]
related:
  - adr/0097-optional-title-backdrop
  - adr/0098-table-scroll-regions-and-stacked-rows
  - adr/0099-index-page-okf-link-names-its-readme-body
  - guides/consumer-setup
---

# Table and footer wrappers, and the image helpers

Most sites need no change. Check the four cases below if your own CSS or code
reaches into tables, the footer's link groups or the image helpers.

## Tables sit in a scroll region

Every Markdown table is now the only child of `div.dk-table-scroll`
([ADR-0098](../adr/0098-table-scroll-regions-and-stacked-rows.md)). A selector
that expects the table as a direct child or a sibling no longer matches it:

| Before | After |
|---|---|
| `.sl-markdown-content > table` | `.sl-markdown-content > .dk-table-scroll > table` |
| `h2#prices + table` | `h2#prices + .dk-table-scroll > table` |
| `.my-block > table` | `.my-block > .dk-table-scroll > table` |

A selector that does not use `>` or `+` (`.sl-markdown-content table`) still
matches. Inside the region, the table is `display: table` again. The region is
what scrolls, so a rule that made the table scroll (`overflow: auto` on the
`table`) is no longer needed.

## The footer groups sit in a section

`nav.dk-machine-links` and `nav.dk-page-formats` now sit in
`section.dk-machine-data`, and each starts with an
`h2.dk-machine-data__heading`. A selector that expects either nav as a direct
child of Starlight's footer area needs the section in its path. The headings
have the fixed ids `dk-machine-data-site` and `dk-machine-data-page`. If a theme
mounts `MachineEntryPoints` or `PageFormats` itself, mount each once per page.

## Two image helpers are gone

`resolveColocatedKey` and `matchGlobKey` in `components/slots/image-paths.ts`
are replaced by `lookupDocImage`. It looks a page-relative path up in the
generated docs image table (`virtual:doc-kitty/doc-images`), wherever
`docsDir` sits. Code that imported the old helpers to find a page's image calls
`lookupDocImage(src, entry.filePath, docsDir, docImages)` with both values
imported from that module.

## An index page's OKF link names its body

On an index page whose README has a body, "This page as data" links the body's
page in the bundle (`/okf/README.md` on the root page) instead of the
section's `index.md`
([ADR-0099](../adr/0099-index-page-okf-link-names-its-readme-body.md)). An
agent that took the root page's OKF link as the bundle's entry point uses the
footer's "OKF bundle" link, `/okf/index.md`, instead.
