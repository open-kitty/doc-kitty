---
section: Added
---

- **The MCP server reports each page's standing (#543).** Before, no
  `doc-kitty-mcp` tool said whether a page was a draft, active or superseded,
  or what kind of page it was, so an agent reading through MCP could not tell
  a draft from an approved page. Now `list_pages`, `search_pages` and
  `get_page` carry each page's `doc_status` and `kind`, verbatim from the same
  index record the web pages, `api/` and the OKF export use. See
  [mcp/README.md](mcp/README.md#page-standing).
