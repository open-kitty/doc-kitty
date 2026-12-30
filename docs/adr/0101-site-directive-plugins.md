---
title: "ADR-0101: A site's own directive plugins run at a fixed, public position"
description: A site can register remark plugins for its own directives. They run just before Markua's callouts, and a plugin claims a block by setting data.hName.
doc_status: active
updated: 2026-12-30T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0030-markua-preprocess-to-directive
  - adr/0057-internal-env-handoff-seam
  - architecture/markua
  - guides/consumer-setup
---

# ADR-0101: A site's own directive plugins run at a fixed, public position

## Status

Accepted (2026-12-30). It decides seam 2 of #577. The maintainer ruled on the
position and on the claiming rule on 30 December 2026.

## Context

A site that wants its own `:::block` could not add one from outside the toolkit.

- `remark-directive` was registered only with the glossary or Markua on.
- With Markua on, the callouts pass turns every unknown block into a generic
  callout, so a later plugin never sees the original.
- An integration placed before the preset runs too early, and one placed after it
  runs too late.

That was the largest reason for a downstream variation to fork.

## Decision

1. **A site registers its plugins in one option**,
   `markdown: { directivePlugins: [plugin, [plugin, options]] }`. A module name is
   refused, because the glossary must be able to run the same function. So is a plugin
   listed twice, which unified would run once with the options merged.
2. **The position is public contract.** Changing it is a breaking change.

   | Order | Pass | When |
   |---|---|---|
   | 1 | `remark-directive` | glossary, Markua or a site plugin |
   | 2 | Markua normalise, footnotes, attributes | Markua |
   | 3 | **the site's plugins, in the order listed** | the option is set |
   | 4 | Markua callouts | Markua |
   | 5 | glossary terms and links | a glossary |
   | 6 | Starlight asides | always |

   A plugin therefore sees Markua's `{#id}` already attached to its block, and the
   glossary links terms in what the plugin produced.
3. **A plugin claims a directive by setting `data.hName`.** The callouts pass skips
   a block that has it. It does so only on a site that sets the option. An unclaimed
   directive renders as it does today.
4. **The glossary's used-terms list replays the plugins.** That list is computed when
   a page renders, in a second module instance, from the page's source. The plugins
   reach it over a `Symbol.for` channel on `globalThis`: ADR-0057's environment
   handoff carries text, not functions. A plugin gets the same file as in the build:
   the page's path, and its frontmatter as written.
5. **A blurb keeps a class Markua does not know.** `{blurb, class: focus}` still
   becomes a `generic` block, but now with `class: focus` in its attributes. Before,
   the normalise pass dropped the class, so no plugin could tell such blurbs apart.
6. **`remark-directive` keeps one owner** (ADR-0030). The option only adds a reason
   to register it.

## Consequences

### Positive

- A site's block works with Markua on or off, and with or without a glossary.
- Without the option, the plugin lists are the same as before.

### Negative

- A plugin must be synchronous and give the same result each time. On a site with a
  glossary it runs twice for a page, and an asynchronous one fails the build there.
- Markua's own passes can no longer move across the site's plugins freely.

### Risks

- **Names that are taken.** Starlight's asides run last and do not look at
  `data.hName`, so they take the blocks `note`, `tip`, `caution` and `danger`. The
  toolkit's `:term` (with a glossary) and `::gherkin` (with that option) ignore a claim
  too. A site must choose another name.
- **Stale pages after a plugin changes.** Astro's content cache does not cover a
  plugin's code. Until a build with `--force`, a page can show the old result while the
  used-terms list shows the new one. The guide says so.

## Alternatives considered

### Run the plugins directly after the normalise pass

The proposal in #577. The plugin would then meet Markua's `{#id}` line as plain
text above its block, and have to handle it itself.

### Require a plugin to replace the node

This needs no change to the callouts pass. But a plugin that sets `data.hName` and
keeps the node, the usual way to write one, would silently become a generic callout.

### Leave the glossary list alone

The list would then name terms the page does not link, or miss terms it does.
