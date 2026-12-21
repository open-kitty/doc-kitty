---
section: Added
---

- **The MCP server is published to GitHub Packages as `@open-kitty/doc-kitty-mcp` (#408).**
  Before, the server in `mcp/` was a private workspace package named
  `@spec-kitty/doc-kitty-mcp`, and the only way to run it was to build it from a
  doc-kitty checkout. Now it carries the toolkit's version and the release
  workflow publishes it with `@open-kitty/doc-toolkit` on every version tag.
  The package is public: any GitHub token with `read:packages` installs it, and
  it ships its LICENSE and NOTICE. A site with `links.mcp` now names the package
  in `llms.txt` and `_links.mcp.title`, and still links the build-from-source
  steps, which need no token. See
  [the MCP server quickstart](docs/guides/mcp-server-quickstart.md).
