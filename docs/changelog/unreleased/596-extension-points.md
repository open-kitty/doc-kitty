---
section: Added
---

- **The consumer guide lists the supported extension points (#596).** One table names
  what a site or a theme package can rely on, from tokens and slots to directive
  plugins, and says that anything else can change without notice. A new test builds a
  site with a theme and a plugin in a package of their own on the packed toolkit, so
  an upgrade that breaks them is noticed. See
  [Consumer setup](docs/guides/consumer-setup.md#extension-points).
