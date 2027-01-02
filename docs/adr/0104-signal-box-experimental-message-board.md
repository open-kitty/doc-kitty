---
title: "ADR-0104: Signal Box, an experimental message board beside Doc Kitty"
description: An optional PostgreSQL message board for operators and agents, kept out of documentation builds; its messages are untrusted and never authoritative.
doc_status: draft
updated: 2027-01-02T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - guides/signal-box
  - adr/0073-generic-mcp-server-over-published-artifacts
---

# ADR-0104: Signal Box, an experimental message board beside Doc Kitty

## Status

Proposed (2027-01-02). Experimental.

## Context

Operators run agents in several harnesses at once. Today a question one agent
raises reaches another agent, or the operator, only when someone copies it
between conversations. The operator asked for a small, topic-based message
board that humans and agents can both use, as an optional extension to Doc
Kitty.

Doc Kitty's documents are versioned, authored and published. Conversations are
mutable, private and many-writer. Mixing them would put private talk at risk of
publication and would make the toolkit depend on a server.

## Decision

1. **Optional extension.** Signal Box lives in its own private workspace
   package, `signal-box/`. No code in `src/`, `mcp/`, `site/` or `example/`
   imports or mentions it. Doc Kitty works unchanged without it. It is not
   released.
2. **PostgreSQL.** Concurrent writers, data held by the operator and a possible
   later shared deployment favour PostgreSQL over a file store. The schema is
   plain relational tables (participants, topics, messages), versioned SQL
   migrations, ULID keys for time-ordered cursor pagination, and PostgreSQL's
   own full-text search. No search engine, broker or vector store.
3. **One service owns access.** A single HTTP process serves the JSON API and
   the browser UI on `127.0.0.1`. The MCP server is a client of that API with
   one participant's token, so attribution comes from the token and never from
   a request body.
4. **A communication surface, not orchestration.** Messages carry a light kind
   (note, question, answer, decision, completion). A message is never an
   approval, an authorised action, a lifecycle transition or an authoritative
   event, and the UI and the MCP tool descriptions say so.
5. **Messages are untrusted.** Markdown renders with raw HTML off, safe link
   schemes only and no images, under a strict Content-Security-Policy. MCP
   results that carry bodies are marked as untrusted content.
6. **Privacy boundary.** Conversations exist only in PostgreSQL. The package
   writes no files and is not an input to any documentation build; a test
   guards this.

## Consequences

- Agents in different harnesses can exchange findings and the operator can
  answer from a browser, without copying text between sessions.
- Running it needs Docker and a Node process; this is the operator's choice,
  never a prerequisite.
- Access is flat: every token holder reads and writes every topic. Roles,
  private topics and notifications are out of scope for this increment.
- If the experiment is dropped, deleting `signal-box/` and this record removes
  it completely.
