---
title: Print and PDF output
description: "Clean browser printing for every page, and a deterministic, verified PDF for each section, built in CI."
doc_status: active
updated: 2026-12-27T00:00:00Z
type: Feature
kind: Feature
moscow:
  level: Could
  rationale: Readers print and archive docs, and a section PDF is what an auditor or a customer asks for. The browser print path and the CI lane cover both without a second toolchain.
tags: [print, pdf, accessibility, ci]
related:
  - adr/0081-print-and-pdf-output-from-built-html-via-chromium
  - guides/printing-and-pdf
  - plans/features/book-manuscript-content-type
---

# Print and PDF output

Every page prints cleanly from the browser, and dark mode prints light. A
section can also be printed as one document at `/print/<section>/`, and CI
turns each section route into a tagged PDF with Chromium. The PDFs are
deterministic: two runs give the same bytes.

Scope: Extended.

Epic: [#377](https://github.com/open-kitty/doc-kitty/issues/377), in the
milestone "Print and PDF". Tracker priority: P3.

Design: [ADR-0081](../../adr/0081-print-and-pdf-output-from-built-html-via-chromium.md).
Guide: [Printing and PDF](../../guides/printing-and-pdf.md).

## Shipped (0.8.0)

- A print layer: print CSS, a force-light hook, page breaks and wrapping code,
  link URLs after the link text, and tabs and disclosures that print open
  (#378, #385 to #390).
- A "Print / Save as PDF" control (#379) and the section print route (#380).
- The `dockitty-pdf` CLI, pinned PDF dates, a determinism test, a structure and
  language gate, a path-scoped CI lane and deployed section PDFs (#392 to #397).

## Open

- Scale the client-mode diagram wait with the diagram count (#475), P2.
- Make the PDF output check a required part of `ci-ok` (#381). The Operator
  ruled on 2026-12-27 that PDF generation is a supported capability, so the
  check that the PDFs exist, are tagged and print deterministically belongs in
  required CI.
- Paged-media polish: running heads, page numbers, optional Paged.js and deck
  PDFs (#383).
- Bundle a set of pages into one portable Markdown document (#483).
- Archival PDF/UA through pandoc and Typst (#384): a deferred spike. It reopens
  only that output route, and only through its own ADR. See the
  [Won't note on the book content type](./book-manuscript-content-type.md).
