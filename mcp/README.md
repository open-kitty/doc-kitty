# @open-kitty/doc-kitty-mcp

Generic MCP server over any published DocKitty corpus. One server, pointed at a
site at launch time, serves that site's published machine artifacts
(`/api/index.json`, `/api/pages/*.json`, `/api/scenarios.json`) to any
MCP-capable agent client over stdio. Read-only, pass-through projection; the
server never derives, ranks, or summarizes content, and never touches the
network in `--dir` mode.

- Transport: MCP over stdio only (no HTTP listener, by design).
- Snapshot-at-start: the corpus is loaded once at launch and pinned for the
  process lifetime, so answers never mix two deploys of one site.
- Requires Node.js >= 22.22.

## Protocol support (NFR-004)

- SDK: `@modelcontextprotocol/server` **2.4.0** (the v2 line), an exact pin and
  the package's one declared runtime dependency.
- Revision negotiation follows the SDK's two eras. A 2026-07-28 client opens
  with `server/discover` and is served on 2026-07-28. A 2025-era client opens
  with `initialize` and gets the revision it asked for when the SDK supports it
  (2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05, 2024-10-07), otherwise
  2025-11-25. `initialize` never answers 2026-07-28: that revision is not
  negotiated through `initialize`.
- A client that claims a 2026-era revision the SDK cannot serve gets the SDK's
  unsupported-protocol-version error, naming the supported revisions, and the
  server reports `UNSUPPORTED_CLIENT_REVISION` on stderr. The conversation is
  never silently degraded.

## Install and client configuration

The full self-serve story (tarball install, client wiring for every MCP
client, the two input modes, Windows notes) lives in the docs guide:
[docs/guides/mcp-server-quickstart.md](../docs/guides/mcp-server-quickstart.md)
- the guide is the single owner so the story cannot drift between surfaces.

In short: install the tarball attached to the GitHub Release, with no token
(`npm i -g https://github.com/open-kitty/doc-kitty/releases/download/v<version>/open-kitty-doc-kitty-mcp-<version>.tgz`,
from the first release after 0.9.1), or `@open-kitty/doc-kitty-mcp` from the
GitHub Packages npm registry (a token with `read:packages` is needed), or build
it from source with `pnpm pack --filter @open-kitty/doc-kitty-mcp` and install
the tarball. Then launch `doc-kitty-mcp --site <url>` or `--dir <path>`. The launch
line is exactly the one the toolkit emits into `_links.mcp.usage` and
`llms.txt` when a site opts in with `links.mcp`; both surfaces name the
package and link the guide's install from the GitHub Release.

## What you get

Tools (always present): `get_site_info`, `list_pages`, `get_page`,
`search_pages`, `list_scenarios`. When the corpus is at or below the resource
threshold, pages are also listed as MCP resources at
`docs://<site-slug>/pages/<id>`; above it, the resource listing is omitted and
tool outputs carry the same URIs, so read-by-URI stays reachable.

### What a connecting agent is told

Every tool carries the MCP annotations `readOnlyHint: true` and
`openWorldHint: false`: it reads the loaded snapshot, changes nothing and
reaches nothing else. A client can use them to decide that a call needs no
approval. They are hints, so the client's own settings still decide.

On connecting, the server also sends short `instructions`: which site this is,
how to search, what `doc_status` means, that drafts are left out, and that a
page is changed in the site's repository and not here. Whether an agent sees
them depends on the client.

### Page standing

Every tool result that describes a page carries that page's standing, so an
agent can tell an active page from a superseded one, or from another
non-draft state:

| Field | Meaning |
|---|---|
| `doc_status` | The page's lifecycle state, for example `active` or `superseded`. |
| `kind` | How to read the page, for example `How-To`, `Reference` or `ADR`. |

`list_pages` and `search_pages` put both fields on each record, and `get_page`
on the page. `get_page` also puts them on each `links.related` entry, for the
page that link points at. The values are the page's index record in
`api/index.json`, verbatim: the same record the web pages, the per-page `api/`
artifacts and the OKF export read. A related link has neither field when the
site's index does not say.

A `resources/list` entry for a page carries both fields under `_meta`, the place
MCP leaves for a server's own fields. Many clients show only the name and the
description, so an agent may not see `_meta`: the tools are the surer way to
read standing. A `resources/read` returns the per-page artifact verbatim, which
itself carries `doc_status` and `kind`.

Both vocabularies are open, and a site can extend them, so treat an unknown
value as data rather than an error. Draft pages are never served to MCP clients,
whatever `DK_PUBLISH_DRAFTS` is set to: the agent surfaces the server reads, such
as `api/index.json`, drop draft pages, so no page is returned with
`doc_status: draft`. A related link can say `draft`, when a page names a draft
as related: the server does not have that page. The draft policy for agent surfaces is open as #476.

Every answer byte-derives from the site's published artifacts. The server
refuses loudly (at launch, exit code 2) on an unknown contract major, an
unreachable source, a malformed artifact, or a torn corpus (mixed `buildId`
values across artifacts); a clean shutdown on stdin close exits 0.

## Error taxonomy (NFR-005)

Every failure mode surfaces as a named, typed error; none manifests as a hang
or as fabricated content. All seven codes:

| Code | Meaning |
| --- | --- |
| UNKNOWN_CONTRACT_MAJOR | The index `version` major is not in the supported set; the server refuses to become ready. Upgrade doc-kitty or pin the matching server major. |
| UNREACHABLE_ENDPOINT | The source fetch failed after the one documented retry (wrong URL, network down). |
| MALFORMED_CORPUS | An artifact failed presence/shape validation. |
| PAGES_LINKS_GATED | The index gates per-page artifact links off; the server degrades to index-only tools and announces it. |
| BUILD_IDENTITY_MISMATCH | Torn corpus read: artifacts carry diverging `buildId` values (the site redeployed mid-load). Restart the server. |
| PAGE_NOT_FOUND | The requested identifier is not present in the loaded snapshot. |
| UNSUPPORTED_CLIENT_REVISION | The connecting client claimed an MCP spec revision this server cannot serve; the wire error names the supported revisions (announced, never silently degraded). |

## Publishing status

Each release ships the package two ways, at the toolkit's version and from the
same verified tarball:

- attached to the GitHub Release with a `SHA256SUMS` file, installable with no
  token (from the first release after 0.9.1, #544);
- published to the GitHub Packages npm registry as `@open-kitty/doc-kitty-mcp`
  (from 0.9.0, #408). The package is public, but GitHub Packages still needs a
  token with `read:packages` to install it.

Building from source (above) needs no token either.

## Development

```bash
pnpm --filter @open-kitty/doc-kitty-mcp build       # tsc emit to dist/
pnpm --filter @open-kitty/doc-kitty-mcp test        # vitest (unit, surface, conformance, perf lanes)
pnpm --filter @open-kitty/doc-kitty-mcp typecheck   # tsc --noEmit over src and tests
pnpm assert:supply-chain                            # NFR-003 closure audit (mcp/scripts/audit-closure.mjs)
```

The supply-chain audit enforces the packaging budget: exactly one declared
runtime dependency (the exact-pinned SDK), at most 5 new lockfile entries
attributable to this package, and zero install scripts anywhere in that
closure.
