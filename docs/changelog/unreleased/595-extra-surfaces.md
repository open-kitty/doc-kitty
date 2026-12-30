---
section: Added
---

- **A site can list its own machine routes (#595).** Name a JSON route in the new
  `extraSurfaces` option, and `/api/index.json` (in `_links.extra`), `/llms.txt` and
  the footer link it, each with the site's base path. A route that does not exist is
  left out. A name or address that belongs to a DocKitty surface stops the build. See
  [Consumer setup](docs/guides/consumer-setup.md#list-your-own-machine-routes).
