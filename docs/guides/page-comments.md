---
title: Page comments
description: Turn on reader comments backed by GitHub Discussions through the hosted giscus, choose how each page maps to its thread, and keep a thread when a page moves.
doc_status: active
updated: 2026-12-27T00:00:00Z
type: Guide
kind: How-To
authors:
  - process:claude-code
tags: [feedback, comments, giscus, consumer]
related:
  - adr/0094-page-comments-through-hosted-giscus
  - plans/features/page-feedback
  - architecture/research/page-feedback-research
  - guides/consumer-setup
---

# Page comments

**Audience.** A site owner who wants readers to comment on pages, and an author
who moves or renames a page that already has comments. The decision is
[ADR-0094](../adr/0094-page-comments-through-hosted-giscus.md).

Page comments put a comments block after the article of each published page.
The threads live in the GitHub Discussions of a repository you choose, through
the hosted [giscus](https://giscus.app). DocKitty stores nothing and adds no
sign-in of its own: a reader who posts signs in to GitHub, and GitHub keeps
the comment.

Comments are **off by default**. A site that does not set `feedback.comments`
builds no comments markup, script or style, and no page contacts giscus.app.

## Before you start

On GitHub, in the repository that will hold the threads:

1. The repository must be public, or readers cannot see the threads.
2. Turn on Discussions (**Settings → General → Features**).
3. Install the [giscus GitHub App](https://github.com/apps/giscus) on it.
4. Create a discussion category for page comments. Use the
   **Announcement** format, so that only maintainers and giscus open new
   discussions: a reader then cannot open a thread that a page would later
   take over.
5. Open [giscus.app](https://giscus.app), enter the repository and the
   category, and copy the `data-repo-id` (`R_…`) and `data-category-id`
   (`DIC_…`) values from the script it shows. They are the node ids DocKitty
   needs. You do not paste the script anywhere: DocKitty writes it.

## Turn comments on

Set `feedback.comments` in `astro.config.mjs`. Every value comes from your
site; the ones below are placeholders.

```js
defineDocKittyIntegrations({
  repository: { provider: 'github', repo: 'example-org/example-docs', branch: 'main' },
  feedback: {
    comments: {
      provider: 'giscus',
      giscus: {
        // repo defaults to repository.repo on a GitHub site.
        repoId: 'R_placeholder',
        category: 'Page comments',
        categoryId: 'DIC_placeholder',
        termPrefix: 'example-docs:',
      },
    },
  },
});
```

That is all: every published page now has a comments block. Nothing in the
toolkit has to change.

| Key | Default | What it does |
|---|---|---|
| `provider` | required | `giscus`, the only provider. |
| `giscus.repo` | `repository.repo` on a GitHub site | `owner/name` of the repository whose Discussions hold the threads. Required when `repository` is not on GitHub. |
| `giscus.repoId` | required | The repository's node id, from giscus.app. |
| `giscus.category` | required | The discussion category name. |
| `giscus.categoryId` | required | The category's node id, from giscus.app. |
| `giscus.mapping` | `specific` | How a page finds its thread. See [Map each page to its thread](#map-each-page-to-its-thread). |
| `giscus.termPrefix` | none | Put before every `specific` term. Set it whenever more than one site can use the same category. |
| `giscus.strict` | `true` | giscus strict matching: the thread must match the whole term, not a title that only contains it. |
| `giscus.reactions` | `true` | The reactions bar on the first post. |
| `giscus.inputPosition` | `bottom` | Where the comment box sits: `top` or `bottom`. |
| `giscus.lang` | `en` | The widget's language, a giscus language code such as `nl` or `zh-CN`. |
| `giscus.theme` | `{ light: 'light', dark: 'dark' }` | The widget theme in the site's light and dark modes. See [Themes](#themes). |
| `load` | `click` | When the widget loads: `click` waits for the reader, `visible` loads it when the block scrolls into view. |
| `sections` | every section | Registry section ids that get comments, such as `['plans', 'adr']`. |
| `labels` | English text | `heading`, `load` and `fallback` replace the block's own text, for another language or tone. `disclosure` is a note shown before the disclosure, such as a translation of it or a site rule; it never replaces it. |

A bad value fails the build with a `[dk-config]` error that names the key.

## What the reader sees

Before anything leaves your site, the block shows:

- a **Comments** heading;
- your `labels.disclosure` note, when you set one;
- a disclosure: comments are public and stored in the Discussions of your
  repository, posting needs a GitHub account, and loading them connects the
  browser to giscus.app and GitHub, which receive the reader's IP address and
  browser details and the page's address, description and thread title, and
  a reader who signs in has the session kept in the site's local storage,
  with links to both privacy policies;
- a **Load comments** button;
- a **Discuss on GitHub** link straight to the thread on GitHub.

The disclosure's facts are fixed: who the third parties are, what they
receive, the two privacy links and when the widget loads. A site cannot drop
them by setting a label. On a site in another language, put a translation in
`labels.disclosure`; the fixed English facts follow it.

giscus.app is first contacted when the reader presses the button. With
`load: 'visible'` it is contacted when the block scrolls into view; the
disclosure then says so, and still comes first. Choose `visible` only if your
site's own privacy notice covers it.

What giscus receives is what its `client.js` puts in the widget address: the
page's URL, its `description` (or `og:description`) meta and the thread term,
which is the page's title under the `title` and `og:title` mappings, as well as
the repository and category settings.

Once the widget has loaded, giscus reports the discussion it shows, and the
**Discuss on GitHub** link is pointed at that discussion. Before that, and
without JavaScript, it points at a search for the page's thread in the
repository's Discussions, or at the discussion itself when the page pins a
number.

A reader who signs in from the widget comes back to the page with a `?giscus=`
session in the address. The widget then loads by itself, because the reader
already chose it. giscus keeps that session in the site's local storage under
`giscus-session`.

The block works with the keyboard: Tab reaches the button, Enter loads the
widget, and focus moves to the comments area, so the next Tab enters the
widget. Its targets are at least 44 by 44 CSS pixels, it wraps on a narrow
screen, and it is left out on paper.

## Which pages get comments

A page gets the block only when all of these hold:

- the site sets `feedback.comments`;
- the page is not a draft (`doc_status: draft`). A draft never gets comments,
  even when `DK_PUBLISH_DRAFTS=on` builds it and even when its frontmatter pins
  a thread: it is not public, and its thread would be;
- the page is a reader's page, not the 404 page or a print document;
- the page is not generated: a page with a `generated` stamp from a DocKitty
  generator, such as a glossary or Gherkin page, gets none, because its text
  comes from another source and a comment on it cannot reach that source. A
  page that was only scaffolded is the author's and gets comments;
- its section is in `sections`, when `sections` is set;
- its frontmatter does not opt out.

A page opts out with:

```yaml
feedback: false
```

`feedback: { comments: false }` does the same. The frontmatter can never turn
comments on for a site that has not.

## Map each page to its thread

giscus finds a page's discussion by a **term**, which is also the title of
the discussion it opens. With strict matching on, giscus looks for the SHA-1
hash of the term in the discussion body, so only a discussion opened for that
exact term matches. The mapping says where the term comes from:

| Mapping | Term | Breaks when |
|---|---|---|
| `specific` (default, recommended) | the page's slug, such as `guides/getting-started`, with `termPrefix` before it; `/` for the home page | the page moves or is renamed. Pin it (below). |
| `pathname` | the URL path, base path included | the site's base path changes, or the page moves. |
| `url` | the whole URL | the domain or the base path changes, or the page moves. |
| `title` | the browser tab title | the page title or the site title changes; two pages with one title share a thread. |
| `og:title` | the page's `og:title` | the page title changes; two pages with one title share a thread. |
| `number` (per page only) | a discussion number | never. The discussion has to exist first. |

`pathname` with strict matching is a sound choice when the site's host and
base path are settled and every site sharing the category has its own base
path, as project sites under one `<org>.github.io` do. The block's GitHub link
then searches for the page's pathname term.

The default, `specific`, uses the slug: it does not change with the domain, the
base path or the title, and it is unique within a site. `termPrefix` makes it
unique across sites. Without one, two sites that share a category would both
map their `guides/` page to one `guides` thread. `number` cannot be set for
the whole site, because every page would then share one thread.

### Several sites in one category

When more than one site uses the same repository and category, as an
organisation's project sites often do, agree on one convention for all of
them. The recommended one: every site keeps the default `specific` mapping and
sets `termPrefix` to its repository name and a colon, such as
`example-docs:`. Repository names are unique within an owner, so nobody keeps a
separate list of site ids, and the terms survive a custom domain or a new base
path. The prefix is a fixed string in each site's config. If the repository is
renamed, keep the old prefix, so existing threads still match. Do not mix
mappings across the sites in one category.

Keep `strict` on. Without it, giscus picks the first discussion whose title
*contains* the term, so `guides` could land on the discussion of
`guides/getting-started`.

### When a page moves or is renamed

With `specific`, a moved page has a new slug, so it would get a new, empty
thread, and its old discussion would stay on GitHub with no page. Keep the old
thread in one of two ways, in the moved page's frontmatter:

```yaml
feedback:
  comments:
    number: 79 # the discussion the page had; see its URL on GitHub
```

```yaml
feedback:
  comments:
    term: example-docs:guides/old-name # the old term, prefix included
```

`number` is the most stable: it survives any later move too. A pinned `term`
is used as written, without `termPrefix`. On a site that uses the `pathname`
mapping, pin the old page's pathname term: its path without the leading slash,
as giscus writes it, such as `doc-kitty/guides/old-name/`. To move the thread to the new term
instead, edit the discussion on GitHub: set its title to the new term. In strict
mode, giscus matches on the SHA-1 hash of the term in the discussion body
(`<!-- sha1: … -->`), so also put the hash of the new term in the body, or pin
the number.

A page can also point at another repository or category, for example a page
that renders a file owned by another project. Set `repo` with `repoId`, and
`category` with `categoryId`, under `feedback.comments` in its frontmatter.

## Themes

The widget follows the site's light and dark modes. It starts in the mode the
page is in, and the site's theme toggle switches it while it is open. Each mode
takes a giscus theme name, such as `light`, `dark`, `dark_dimmed` or
`noborder_light`, or the absolute `https://` URL of a giscus theme sheet:

```js
giscus: {
  // …
  theme: {
    light: 'https://docs.example.org/giscus/light.css',
    dark: 'https://docs.example.org/giscus/dark.css',
  },
},
```

giscus loads a theme sheet from its own iframe, so the sheet must be public
and served with CORS, as GitHub Pages does. A theme package can publish such
a pair for its sites. One string sets both modes; `preferred_color_scheme`
follows the reader's system setting instead of the site's toggle.

The block around the widget uses Starlight's colour tokens, so it matches the
default theme and any brand theme. A theme restyles it through the
`.dk-comments`, `.dk-comments__heading`, `.dk-comments__disclosure`,
`.dk-comments__load` and `.dk-comments__fallback` classes.

## Content Security Policy

A site with a Content Security Policy must allow `https://giscus.app` in
three directives:

- `script-src`: giscus's `client.js` runs in the page;
- `frame-src`: the comments run in its iframe;
- `style-src`: `client.js` adds a stylesheet link to the page's head,
  `https://giscus.app/default.css`, which sizes the iframe.

The hosted `client.js` is not versioned and DocKitty loads it without
Subresource Integrity, because giscus publishes no pinned build or hash. giscus
can change it at any time, and the changed script runs in your pages with
their privileges. A site that cannot accept that should leave comments off.

## How it is checked

- `src/tests/comments-options.test.ts`: the option and frontmatter checks,
  which pages get comments, and which term each mapping gives.
- `src/tests/page-comments-build.test.ts`: a default build holds no trace of
  giscus; a build with the option alone gives each published page its thread,
  and none to drafts, generated pages, the 404 page and pages that opt out.
- `tests/a11y/page-comments.spec.ts`: in a browser, with giscus.app answered by
  a stand-in, no request before the reader acts, the keyboard path, the theme
  toggle, the GitHub link, a narrow screen and Axe in both modes.
- `tests/a11y/page-comments-disabled.spec.ts`: the example, which leaves
  comments off, makes no request to giscus.app.
