---
section: Added
---

- **Install the toolkit and the MCP server without a token (#544).** Before,
  `@open-kitty/doc-toolkit` and `@open-kitty/doc-kitty-mcp` installed only from
  GitHub Packages, which needs a GitHub token with `read:packages` even for
  public packages. Now each release attaches both tarballs, with a
  `SHA256SUMS` file, to its GitHub Release, so
  `npm install https://github.com/open-kitty/doc-kitty/releases/download/v<version>/open-kitty-doc-toolkit-<version>.tgz`
  works with no account. The release attaches the same verified bytes it
  publishes to GitHub Packages, which is unchanged. See
  [Releasing](docs/operations/releasing.md#release-assets-the-token-free-route)
  and [Consumer setup](docs/guides/consumer-setup.md#quick-install).
