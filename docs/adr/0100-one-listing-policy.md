---
title: "ADR-0100: One listing policy decides which published pages are listed"
description: A site may unlist pages by status or one by one, and may list its published drafts in chosen places. One rule serves every surface, and the default is unchanged.
doc_status: active
updated: 2026-12-30T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0059-content-graph-and-okf-alignment
  - adr/0062-specification-layout-and-draft-notice
  - adr/0088-required-fields-when-status
  - guides/draft-publication
---

# ADR-0100: One listing policy decides which published pages are listed

## Status

Accepted (2026-12-30), except decision 5. It covers #576 and #476. The maintainer
accepted the other decisions on 30 December 2026, and ruled the same day that
unlisted pages also stay out of print documents and PDFs (decision 4). Decision 5,
listing drafts, stays proposed until the Architect's ruling D10
(open-kitty/wayfinder#134); the others do not depend on it.

## Context

Two sites want opposite things, and the toolkit can give neither.

- **Hide retired pages (#576).** `deprecated` and `superseded` pages are listed
  everywhere an `active` page is: hubs, search, sitemap, feeds, `llms.txt`, the
  agent API, the content graph and the OKF bundle. A site that keeps them for
  history cannot stop offering them to readers and agents.
- **List published drafts (#476).** On some sites `draft` means "not yet approved",
  not "unfinished". Wayfinder publishes 251 of its 261 pages that way, and readers
  can find almost none of them through hubs or search.

The cause is one rule doing two jobs. `isPublished` means "not a draft", and is
used both for "does this page count as published?" and "do we list it here?".
Not every surface asks it, either: search is switched off in the docs loader, and
the sitemap, the content graph and the OKF bundle work from a list of draft routes
read from disk.

Parts of this exist per page. `pagefind: false` leaves a page out of search,
`sidebar.hidden` out of the sidebar, and `agent.discoverable: false` out of the
agent listings. Nothing covers hubs, feeds or the sitemap, and nothing works by
status.

## Decision

1. **Published and listed are separate questions.** Whether a page is built stays
   with `DK_PUBLISH_DRAFTS`. Whether a built page is listed is decided by one
   shared rule, which takes the page, the surface and the site's policy. Every
   surface asks that rule and none keeps a test of its own.
2. **A site unlists by status, in its charter.** The charter already owns the
   statuses, and both the build and the standalone gates read it.

   ```yaml
   # docs/_meta/charter.yaml
   listing:
     unlisted: [deprecated, superseded]
   ```

3. **A page can unlist itself** with `listed: false` in its frontmatter. Its
   `doc_status` is untouched. There is no `listed: true` that overrides the site's
   policy, so the charter remains a reliable statement of what is offered.
4. **An unlisted page is still a page.** It is built, its URL works, and links and
   `related` entries to it resolve. It is left out of hubs, the generated sidebar,
   search, the sitemap, feeds, `llms.txt`, the agent API's listing, the content
   graph, the OKF bundle, and print documents and PDFs, and it carries `noindex`.
   The site's root page is always listed.
5. **A site may list its published drafts in named places** (waits for D10):

   ```yaml
   listing:
     drafts_in: [hubs, search]   # also: agents
   ```

   `agents` covers `llms.txt`, the agent API, the content graph and the OKF
   bundle together, so those four never disagree. A listed draft shows its status
   wherever it is listed. It stays `noindex` and out of the sitemap and feeds, and
   this setting offers no way to change that. With `DK_PUBLISH_DRAFTS=off` there
   is no draft to list.
6. **A partial answer says so.** On a site that sets `listing`, the agent API's
   index and the OKF bundle record how many built pages they leave out, by reason.
   This carries over the open criterion of #309.
7. **A mistake stops the build.** An unknown status or place fails, naming the
   legal ones. `draft` in `unlisted` fails too, since drafts have their own key.
8. **Without `listing` or `listed`, output is byte-identical.**

The work lands in two steps: the shared rule with decisions 2 to 4, 6 and 7, then
decision 5 once D10 allows it.

## Consequences

### Positive

- One place answers "why is this page not listed?", for every surface.
- Both needs are met without a new meaning for any status.
- A later surface gets the policy by asking the shared rule.

### Negative

- Search, the sitemap, the content graph and the OKF bundle must move to the shared
  rule, which touches most routes in one change.
- A site that unlists `superseded` also drops superseded decision records from its
  decision hub. The guide must say so.

### Risks

- **The build id.** It covers published pages only, so a build with drafts and one
  without have the same id. Listing drafts to agents ends that for the site that
  chooses it: its id must then cover the drafts it lists, or an agent could miss a
  change.
- **Draft content reaching agents.** An agent may treat a listed draft as settled.
  Its status is in every record, but nothing makes an agent read it. That is why
  `agents` must be named and is not implied by `hubs` or `search`.

## Alternatives considered

### Two separate features

One option for drafts and another for deprecated pages is quicker to start, but
both change the same filters, and the two would meet in every surface.

### An option in `defineDocKittyIntegrations`

Issue #476 suggests `drafts: { list: [...] }` there. The standalone gates do not read
that option, and the statuses it would name live in the charter.

### A listing table for each status and surface

It could express anything, including `deprecated` in search but not in hubs. No site
has asked for that, and each cell is another combination to test.

### `nav_visibility: hidden`

Issue #576 suggests this name. The field also covers search, feeds and agents, so a name
about navigation would mislead.

### A notice on deprecated pages

Issue #576 also asks for one, like the draft notice of ADR-0062. It concerns the page
itself, not where it is listed, and needs its own issue.

## References

- Issues #476, #576 and #309; open-kitty/wayfinder#134.
- `src/lib/metadata.ts` (`isPublished`, `isAgentDiscoverable`), `src/lib/schema.ts`
  (`applyDraftPolicy`), `src/lib/hub-children.mjs`, `src/lib/draft-publication.mjs`
  (`draftRoutesOf`), `src/lib/routes/shared.ts` (`buildIdForBuild`).
- [Draft publication](../guides/draft-publication.md).
