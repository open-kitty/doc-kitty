---
section: Added
---

- **A site can add its own `:::block` (#577).** Before, a site could not add a
  directive from outside the toolkit: with Markua on, an unknown block always became
  a generic callout. Now `markdown: { directivePlugins: [myPlugin] }` runs your
  remark plugins at a fixed position, with Markua on or off, and the glossary sees
  what they produce. A plugin can also claim a Markua blurb by a class of your own,
  such as `{blurb, class: focus}`. See
  [Consumer setup](docs/guides/consumer-setup.md#optional-your-own-directives) and
  [ADR-0101](docs/adr/0101-site-directive-plugins.md).
