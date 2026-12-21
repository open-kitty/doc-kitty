---
section: Documentation
---

- **The guides say the MCP server is published (#408).** Before, the consumer
  setup guide, the MCP server quickstart and the metadata model said
  `@open-kitty/doc-kitty-mcp` was not published yet, although 0.9.0 published
  it to GitHub Packages. Now they name the package and its version, give the
  install line (`npm i -g @open-kitty/doc-kitty-mcp@<version>`), say that an
  install from GitHub Packages needs a token with `read:packages`, and describe
  the `links.mcp` pointer as 0.9.0 emits it. A test keeps the pinned version in
  step with the toolkit's.
