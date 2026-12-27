---
title: Selective/redacted publishing (projection)
description: "A projection pipeline that publishes a filtered, redacted subset of a private docs tree."
doc_status: active
updated: 2026-12-27T00:00:00Z
type: Feature
kind: Feature
moscow:
  level: Won't
  rationale: Only needed to publish a filtered subset of a private tree, so it is out of this scope and revisited on demand.
tags: [publishing, projection]
related:
  - adr/0006-direct-render-default-projection-deferred
---

# Selective/redacted publishing (projection)

Mission M8. A projection pipeline that publishes a filtered, redacted subset of a
private docs tree instead of rendering it directly.

Scope: Out (this cycle). It stays Won't.

Two tracker items sit near it and are not a projection pipeline:

- [#312](https://github.com/open-kitty/doc-kitty/issues/312), per-file
  exclusion, leaves named files out of the build, as
  [ADR-0070](../../adr/0070-excluded-folders.md) does for folders. It filters
  what is rendered, and it does not redact or rewrite a page.
- [#309](https://github.com/open-kitty/doc-kitty/issues/309), drafts in the OKF
  export, closed as a duplicate of #476: one policy for listing published
  drafts on every surface. That is a listing rule over the same tree.

Design: [ADR-0006](../../adr/0006-direct-render-default-projection-deferred.md).
