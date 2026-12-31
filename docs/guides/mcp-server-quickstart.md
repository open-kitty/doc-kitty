---
title: MCP server quickstart
description: Point any MCP client at a published DocKitty site, or at a local build, with the generic doc-kitty-mcp server, so your agent can read your docs.
doc_status: active
updated: 2026-12-30T00:00:00Z
type: Guide
kind: How-To
tags: [mcp, agents, interoperability]
related:
  - adr/0073-generic-mcp-server-over-published-artifacts
  - architecture/generators
---

# MCP server quickstart

One generic MCP server, `@open-kitty/doc-kitty-mcp`, serves any DocKitty
site's published discovery artifacts (`/api/index.json`, `/api/pages/*.json`,
`/api/scenarios.json`) to MCP clients over stdio. You never generate or host a
server per site; you launch the one server with a site URL or a build
directory.

Prereqs: Node >= 22.22 and an MCP client (Claude Code/Desktop, Cursor,
VS Code, opencode...).

## Install from the GitHub Release

No token, no `.npmrc`: each release attaches the server's tarball to its
[GitHub Release](https://github.com/open-kitty/doc-kitty/releases), beside the
toolkit's and a `SHA256SUMS` file. Install it from the asset URL:

```bash
npm i -g https://github.com/open-kitty/doc-kitty/releases/download/v0.12.1/open-kitty-doc-kitty-mcp-0.12.1.tgz
```

The assets start with the first release after 0.9.1. Releases are immutable,
so v0.9.1 and earlier never will have them: for those, use GitHub Packages
below or build from source. The tarball is the same bytes the
release publishes to GitHub Packages.

An MCP client can also launch it without a global install:

```json
{
  "mcpServers": {
    "my-docs": {
      "command": "npx",
      "args": ["-y", "--package=https://github.com/open-kitty/doc-kitty/releases/download/v0.12.1/open-kitty-doc-kitty-mcp-0.12.1.tgz",
               "doc-kitty-mcp", "--site", "https://my-org.github.io/my-docs"]
    }
  }
}
```

## Install from GitHub Packages

From 0.9.0 (#408), the server is also published to the GitHub Packages npm
registry as `@open-kitty/doc-kitty-mcp`, with `@open-kitty/doc-toolkit` and at
the same version. The package is public, but GitHub Packages never
serves a package anonymously: map the scope in your project's `.npmrc`
(`@open-kitty:registry=https://npm.pkg.github.com`) and put a token with
`read:packages` in your user-level `~/.npmrc`, as the
[consumer setup guide](./consumer-setup.md) shows for the toolkit. Then:

```bash
npm i -g @open-kitty/doc-kitty-mcp   # or run it once: npx -y @open-kitty/doc-kitty-mcp --site <url>
```

## Build from source

To run unreleased changes, or on a release without assets, build the server from
a doc-kitty checkout and install the packed tarball:

```bash
git clone https://github.com/open-kitty/doc-kitty.git && cd doc-kitty
corepack enable && pnpm install
pnpm pack --filter @open-kitty/doc-kitty-mcp        # builds dist/, writes open-kitty-doc-kitty-mcp-<version>.tgz
npm i -g ./open-kitty-doc-kitty-mcp-<version>.tgz   # or: npx ./open-kitty-doc-kitty-mcp-<version>.tgz
```

`npm i -g` puts the `doc-kitty-mcp` bin on your `PATH`. The `npx` form runs it
once without installing it.

## Against a deployed site

Wire the installed bin into your MCP client config:

```json
{
  "mcpServers": {
    "my-docs": {
      "command": "doc-kitty-mcp",
      "args": ["--site", "https://my-org.github.io/my-docs"]
    }
  }
}
```

(On Windows, wrap the command as `cmd /c doc-kitty-mcp ...`.)

Standalone smoke: launch with `--site` or `--dir` and drive it with
`@modelcontextprotocol/inspector`.

## Against a local build

```bash
cd my-docs-repo
npx astro build            # or the repo's own build
doc-kitty-mcp --dir ./dist # the bin you installed above
```

Links embedded in answers resolve against your local build, not the
build-time baked origin (override with `--link-base <uri>`).

## Let your own site advertise the wiring

Pass `links: { mcp: true }` to `agentIndexRoute` (and to `llmsTxtRoute` for
the human-facing line). It is opt-in and defaults to off.

Both surfaces name the package, `@open-kitty/doc-kitty-mcp`, and link
[Install from the GitHub Release](#install-from-the-github-release), which needs
no token:

- `/api/index.json` carries `_links.mcp` with `href` set to this page's
  GitHub Release section, a `title` that names the package, and `usage` set to the launch line for your site
  (`doc-kitty-mcp --site <your site URL>`), which works once the server is
  installed.
- `llms.txt` gains one line: `MCP server (@open-kitty/doc-kitty-mcp, installs from
  the GitHub Release without a token: <link>): once installed, doc-kitty-mcp
  --site <your site URL> serves the machine index (...) to MCP clients`.

With `mcp` unset or `false`, neither surface mentions the server. Sites built
with toolkit 0.11.0 or earlier still link [Build from source](#build-from-source),
and before 0.9.0 also say "not published yet"; rebuilding with a later release
updates the pointer.

## What you get

- Five read-only tools: `get_site_info`, `list_pages`, `get_page`,
  `search_pages` (registry order, capped at 25, published fields only),
  `list_scenarios`. Each one carries the MCP `readOnlyHint`, which a client can
  use to skip asking for approval.
- Short instructions on connecting, for clients that pass them on: how to
  search, how to judge a page, and where to change one.
- Each page's standing: `list_pages`, `search_pages` and `get_page` carry its
  `doc_status` (for example `active` or `superseded`) and its `kind`, so your
  agent can tell an active page from a superseded one. `get_page` gives them
  for each related link too, and a listed resource carries them in `_meta`. Drafts are never served
  to MCP clients: the agent surfaces drop them, whatever the build's draft
  setting (the policy is open as #476).
- Resources at `docs://<site>/pages/<id>` when the corpus is at or below the
  listing threshold (default 1000 pages; `--resource-threshold <n>` changes
  it); above the threshold the tools carry each page's `uri` so read-by-URI
  still works.
- Everything answers from the site build's published discovery artifacts; the
  server never re-reads your markdown sources and never derives content.
- Both MCP protocol eras: a client on revision 2026-07-28 connects with
  `server/discover`, and a 2025-era client with `initialize`.

## Common failures and what they mean

| Message | Meaning |
|---|---|
| UNKNOWN_CONTRACT_MAJOR | the site was built by an incompatible doc-kitty version; upgrade doc-kitty or pin the matching server major |
| UNSUPPORTED_CLIENT_REVISION | your client claimed a 2026-era MCP spec revision the server cannot serve; the wire error names the ones it can (2026-07-28). A 2025-era client that opens with `initialize` is never refused: it is answered 2025-11-25 or the older revision it asked for |
| UNREACHABLE_ENDPOINT | URL wrong or network down (one retry happened already) |
| MALFORMED_CORPUS | a published artifact failed shape validation; rebuild the site |
| PAGES_LINKS_GATED | the site config disables per-page artifacts; index-only tools available |
| BUILD_IDENTITY_MISMATCH | the site redeployed while the server was loading; restart the server |
| PAGE_NOT_FOUND | the identifier is not in the loaded corpus; list pages first |
