---
title: Book / manuscript content type
description: "A dedicated book or manuscript content type for long-form, chaptered publishing."
doc_status: active
updated: 2026-12-27T00:00:00Z
type: Feature
kind: Feature
moscow:
  level: Won't
  rationale: It competes with Leanpub, and doc-kitty stays a docsite plus presentations.
tags: [content-type, book]
related:
  - architecture/research/ars-rethorica-book-example
  - plans/features/print-and-pdf
---

# Book / manuscript content type

A dedicated book or manuscript content type for long-form, chaptered publishing.

Scope: Out (this cycle).

## What this Won't covers

The Operator ruled on the boundary on 2026-11-21 (D5):

- **Print and PDF output of the docsite is in scope**, including a PDF of the
  whole site. It is the [Print and PDF output](./print-and-pdf.md) feature,
  epic #377.
- **The in-tool book or manuscript content type stays Won't.** doc-kitty gains
  no chaptered book model, no manuscript layout and no publishing workflow of
  its own.
- **#384 (PDF/UA through pandoc and Typst) reopens only that archival output
  route**, and only through its own ADR. It does not reopen the content type.

Design: [ars-rethorica book example](../../architecture/research/ars-rethorica-book-example.md).
