---
section: Added
---

- **The MCP server reports each page's standing (#543).** Before, no
  `doc-kitty-mcp` tool said whether a page was active or superseded, or what
  kind of page it was, so an agent reading through MCP could not tell an
  active page from a superseded one. Now `list_pages`, `search_pages` and
  `get_page` carry each page's `doc_status` and `kind`, verbatim from the same
  index record the web pages, `api/` and the OKF export use. Drafts are never
  served to MCP clients, because the agent surfaces drop them; the draft
  policy is open as #476. See [mcp/README.md](mcp/README.md#page-standing).
