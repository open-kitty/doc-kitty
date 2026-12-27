---
title: Agent retrieval fidelity
description: "Make the MCP server, the JSON agent API, the OKF bundle and llms.txt answer as well as the plain Markdown tree does."
doc_status: active
updated: 2026-12-27T00:00:00Z
type: Feature
kind: Feature
moscow:
  level: Should
  rationale: In a four-route retrieval experiment only the Markdown tree answered every question. Each miss on the other routes traced to a gap in what the toolkit emits.
tags: [agents, retrieval, mcp, okf, llms-txt]
related:
  - plans/features/generators-rss-llms
  - plans/features/generated-sitemap-and-read-api
  - guides/mcp-server-quickstart
  - guides/export-okf-bundle
---

# Agent retrieval fidelity

doc-kitty serves agents through four routes: the MCP server, the JSON agent
API, the OKF bundle and `llms.txt` with the Markdown tree. A retrieval
experiment on the spec-kitty-charter site (toolkit 0.7.0, 225 pages) had four
agents answer the same six questions, one route each. Only the Markdown route
answered all six. This feature closes the gaps behind the other misses.

Scope: Extended.

Epic: [#352](https://github.com/open-kitty/doc-kitty/issues/352), in the
milestone "Agents retrieve faithfully". Tracker priority: P2.

## Shipped

- The MCP server is published with the toolkit as `@open-kitty/doc-kitty-mcp`
  (0.9.0), and `links.mcp` names it (#307).
- The OKF draft question moved to the site-wide draft policy, #476 (#309,
  closed as its duplicate).

## Open

- A repeatable four-route retrieval check (#358).
- MCP tools that return each page's `doc_status` and `kind` (#543), and an
  opt-in body-text match in `search_pages` (#308).
- A static full-text search artifact for the agent API (#310).
- Corpus links relative to the serving site, with the canonical URL kept
  separately (#311).
- The `llms.txt` launch line for the published MCP server (#408).

The scale side of the same surfaces (`llms.txt` and `api/index.json` past a few
thousand pages) is epic [#286](https://github.com/open-kitty/doc-kitty/issues/286),
listed in the [roadmap](../roadmap.md).
