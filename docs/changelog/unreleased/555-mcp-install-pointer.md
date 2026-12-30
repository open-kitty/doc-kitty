---
section: Changed
---

- **The MCP pointer links the install that needs no token (#555).** On a site
  with `links: { mcp: true }`, `llms.txt` and `_links.mcp` in `/api/index.json`
  tell an agent where to get the MCP server. Before, they named GitHub Packages,
  which needs a token, and linked the steps to build the server from source. Now
  they link the install from the GitHub Release. Rebuild your site to update the
  pointer; links in sites that are already built keep working. See the
  [MCP server quickstart](docs/guides/mcp-server-quickstart.md#install-from-the-github-release).
