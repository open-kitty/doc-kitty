---
title: "ADR-0094: Page comments through the hosted giscus"
description: An opt-in feedback.comments option puts a giscus thread, stored in GitHub Discussions, after each published page, behind a disclosure and the reader's own action.
doc_status: active
updated: 2026-12-27T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - plans/features/page-feedback
  - architecture/research/page-feedback-research
  - guides/page-comments
  - adr/0081-print-and-pdf-output-from-built-html-via-chromium
---

# ADR-0094: Page comments through the hosted giscus

## Status

Proposed (2026-12-27).

## Context

Readers of plan, ADR and pack pages have no place to respond on the page. The
[page feedback research](../architecture/research/page-feedback-research.md)
compared the options and chose giscus for GitHub sites first; the
[page feedback plan](../plans/features/page-feedback.md) makes it slice 2.
Open Kitty wants a common public space backed by GitHub Discussions, with no
new infrastructure, and its sites build on DocKitty.

The constraints:

- No store and no identity of our own. GitHub Discussions holds every thread;
  a reader who posts signs in to GitHub.
- A generic feature. Nothing names an Open Kitty repository, and a site turns it
  on without changing the toolkit.
- Off by default, and off means off: no markup, no script, no request.
- A third party is contacted only after the reader is told, and normally only
  after the reader asks.
- Never on content that is not public, whatever the site or the page sets.
- A page must not land on a thread that belongs to something else.

## Decision

1. **One option, `feedback.comments`, with `provider: 'giscus'`.** It sits under
   `feedback`, the key the plan reserves for edit links and comments, and goes
   through the page-chrome handoff (`chromeOptions()`), validated eagerly with
   `[dk-config]` errors. `giscus.repoId`, `category` and `categoryId` are
   required; `giscus.repo` defaults to `repository.repo` on a GitHub site. Only
   the hosted giscus.app is supported; the loader names it as a constant.
2. **Opt-in through the manifest.** `virtual:doc-kitty/manifest` exports
   `PageComments` only when the option is set, as it does the print layer
   (ADR-0081). The Footer carrier renders it before Starlight's article footer,
   rebound to an empty fragment otherwise, so a site without the option builds
   byte-identical pages and bundles none of the block.
3. **Disclosure first, then the reader's action.** The block renders a heading,
   a disclosure (public comments, stored in the named repository's Discussions,
   GitHub sign-in to post, giscus.app and GitHub receive the reader's IP and
   browser details and the page's address, description and thread title, a
   signed-in session is kept in the site's local storage, with both privacy
   policies), a **Load comments** button and
   a direct **Discuss on GitHub** link. giscus's `client.js` is added only when
   the reader presses the button, or with `load: 'visible'`, which the site
   chooses and the disclosure states, when the block scrolls into view. The
   return from a giscus sign-in (`?giscus=`) loads it too: the reader started it.
   The disclosure's facts are fixed: the provider, the data it receives, both
   privacy links and when it loads. A site's `labels.disclosure` is a note shown
   before them, for a translation or a site rule; it adds to the facts and
   cannot remove them.
4. **Never on a page that is not public.** The block resolves to nothing on a
   draft (the shared `isDraftEntry` predicate), on the 404 page, on a print
   document, on a generated page (an ownership `generated` stamp, the guard
   `sourceLink()` uses, such as a glossary or Gherkin page), outside the listed
   `sections`, and on a page with `feedback: false`. The frontmatter can pin or redirect a thread, never turn
   comments on, and a draft is excluded before the frontmatter is read.
5. **A stable, unique term by default.** The default mapping is `specific` with
   the page slug as the term, a site `termPrefix` before it, and giscus strict
   matching on. A page that moves keeps its thread with `feedback.comments.number`
   or `.term`. A site-wide `number` mapping is refused, because every page would
   share one thread. Sites that share a category each keep `specific` and set
   their repository name and a colon as `termPrefix`, a fixed string kept across
   renames (the guide's recommended convention).
6. **The widget follows the site's mode.** The theme is a `{ light, dark }` pair
   of giscus theme names or `https://` sheet URLs; the start theme comes from
   `<html data-theme>`, and the site toggle is sent to the iframe with giscus's
   `setConfig` message. The block itself uses Starlight's tokens.

## Differences from the plan and its issues

The [page feedback plan](../plans/features/page-feedback.md) (slice 2) and its
issues (#319 for the slice, #325 for the config contract) sketch the option.
This decision differs from them in these points:

- **No `scope` key.** Every thread is a page thread, so `feedback.comments`
  takes no `scope` and refuses one as an unknown key. Section threads (slice 4)
  add `scope`, with `page` as its default, without changing what a site sets
  today.
- **Per-section enablement is the `sections` list, not `sections.yaml`.** A
  site lists the registry section ids that get comments under
  `feedback.comments.sections`; nothing is read from `sections.yaml`, and a
  section cannot opt out there. Per page, `feedback: false` works as planned,
  and `feedback: { comments: false }` does the same.
- **The `feedback` contract covers comments only.** `feedback.editLink`
  (slice 1, #150), the guard for verbatim open-pack artefacts and the later
  provider names are not decided here: `feedback` accepts only `comments` until
  those slices add their keys. #325 asks for one ADR on the whole contract;
  this one records its comments part.
- **Generated pages follow `sourceLink()`.** A page with an ownership
  `generated` stamp gets no comments, as #325 proposes; a page the scaffold
  only started keeps them.
- **The term is the slug with a site prefix.** The default term is
  `termPrefix` and the slug, not the bare slug, so sites that share a category
  stay apart; with no `termPrefix` it is the bare slug.
- **Not only GitHub sites.** The repository holding the threads is on GitHub,
  but the site's own `repository` need not be: `giscus.repo` names it.
- **Additions.** The disclosure and the reader's click (`load`), the
  `labels`, per-page thread pins (`number`, `term`) and per-page repository
  and category, the other giscus mappings, and the exclusion of the 404 page
  and print documents are not in the plan.

## Consequences

### Positive

- A site gets comments from its config alone, and pays nothing when it does not.
- No data reaches a third party before the reader has read who it is.
- The default term does not change with the domain, the base path or the title,
  and the prefix keeps sites that share a category apart.

### Negative

- GitHub only. Sites on other hosts need slice 3 (an issue link) or a later
  provider.
- giscus's `client.js` runs in the page once loaded, with the page's
  privileges. A site with a Content Security Policy must allow giscus.app in
  `script-src`, `frame-src` and `style-src` (the script adds giscus's
  `default.css` to the page).
- A moved page needs an author to pin its thread; nothing does it for them yet.

### Risks

- giscus is a third-party service with no service level. When it is down the
  **Discuss on GitHub** link still works.
- The hosted `client.js` is unversioned and loaded without Subresource
  Integrity: giscus publishes no pinned build or hash. It can change under the
  site at any time, and the changed script runs with the page's privileges.
  The disclosure, the reader's click and the off-by-default option limit who
  runs it; they do not limit what it does.
- giscus's attributes and messages could change. The loader uses only the ones
  giscus documents, and the browser suite checks them against a stand-in.

## Alternatives considered

### Load giscus on every page by default

Simplest for readers, but it contacts a third party before the reader has been
told, and puts a script on sites that never asked for one.

### Build the giscus iframe ourselves instead of loading `client.js`

It would keep giscus's script out of the page, but it copies giscus's
undocumented widget protocol (session handling, resizing) and breaks when it
changes.

### `pathname` as the default mapping

giscus's own default. It changes with the base path, and without strict
matching it can land on any discussion whose title contains the path.

### utterances, Hypothesis or a self-hosted service

Compared in the research. utterances uses Issues; Hypothesis and self-hosted
services bring an account system or a server, which this decision avoids.

## References

- [Page comments guide](../guides/page-comments.md)
- [giscus](https://giscus.app) and its
  [advanced usage](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md)
