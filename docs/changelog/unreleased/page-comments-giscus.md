---
section: Added
---

- **Opt-in page comments through the hosted giscus.** Before, a page had no
  place for readers to respond. Now a site that sets `feedback.comments`
  (`provider: 'giscus'`, with its repository and discussion category ids) gets
  a comments block after the article of each published page, stored in GitHub
  Discussions. The block shows a third-party disclosure (what giscus.app and
  GitHub receive, and the privacy policies; a site's label adds a note before
  it and cannot replace it) and a "Discuss on GitHub" link, and loads giscus
  only when the reader asks (or, with `load: 'visible'`, when it scrolls into
  view). Drafts and generated pages (glossary, Gherkin) never get comments; a
  page opts out with `feedback: false` or keeps a thread after a move with
  `feedback.comments.number` or `.term`. The widget follows the site's light
  and dark modes. Off by default: a site without the option builds the same
  pages and makes no giscus request. See
  [ADR-0094](docs/adr/0094-page-comments-through-hosted-giscus.md) and
  [Page comments](docs/guides/page-comments.md).
