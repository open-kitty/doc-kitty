---
section: Added
---

- **The MCP server says whether a related page or a listed resource is current
  (#554).** Before, `get_page` named related pages by title and address only, and
  a resource listing said nothing about a page's state, so an agent had to open a
  page to learn that it was superseded. Now each `links.related` entry carries
  `doc_status` and `kind`, and so does each listed page, under `_meta`. See
  [Page standing](mcp/README.md#page-standing).
