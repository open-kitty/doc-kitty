---
section: Added
---

- **The MCP server says that it is read-only and how to use it (#617).** Before,
  a client could not tell that the five tools only read, so some asked for
  approval on every call, and an agent had to guess how search works. Now every
  tool carries the `readOnlyHint` and `openWorldHint` annotations, and the
  server sends short instructions on connecting: how to search, what
  `doc_status` means, that drafts are left out, and where a page is changed.
  See the [MCP README](mcp/README.md#what-a-connecting-agent-is-told).
