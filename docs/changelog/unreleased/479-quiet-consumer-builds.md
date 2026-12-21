---
section: Fixed
---

- **Consumer builds no longer print the toolkit's content warnings (#479).**
  Before, every generated page (print, paged hub and OpenAPI pages) and the
  built-in 404 page made Astro warn `Entry docs → <id> was not found` twice,
  and a site without a `bibliography` or `tools` collection got "does not exist
  or is empty" warnings. Now the toolkit skips lookups for pages Starlight made
  up and reads a catalog only when a page cites it. Starlight's own two
  warnings remain; see the consumer setup guide's "Build warnings".
