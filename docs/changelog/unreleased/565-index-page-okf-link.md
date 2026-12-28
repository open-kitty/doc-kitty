---
section: Changed
---
- **An index page's "This page as data" OKF link names its own text (#565).**
  Before, on the root page and on every hub, the OKF link named the section's
  `index.md` listing. On the root page that is the same file as the site-wide
  "OKF bundle" link. Now an index page whose README has a body links that
  body's page in the bundle, for example `/okf/README.md` on the root page; a
  body-less index keeps its listing. The head's `rel="alternate"` link follows.
  See [ADR-0099](docs/adr/0099-index-page-okf-link-names-its-readme-body.md).
