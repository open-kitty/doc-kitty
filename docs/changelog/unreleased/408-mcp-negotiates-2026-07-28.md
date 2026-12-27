---
section: Fixed
---

- **The MCP server connects with clients on protocol revision 2026-07-28 (#408).**
  Before, `doc-kitty-mcp` served only the 2025 era over stdio: a client's
  opening `server/discover` probe was answered "Method not found", so a client
  pinned to 2026-07-28 could not connect and an auto-negotiating one fell back
  to 2025-11-25. Now the server answers `server/discover` and serves the whole
  conversation on 2026-07-28, and 2025-era clients that open with `initialize`
  are served as before. A client claiming a revision the server cannot serve
  gets an error naming the supported ones. See
  [mcp/README.md](mcp/README.md#protocol-support-nfr-004).
