---
title: "ADR-0102: A charter can add page types and kinds"
description: The charter's vocabulary axes gain an extend-only add list, and a type that a registered section declares counts as known for the pages in that section.
doc_status: active
updated: 2026-12-30T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0031-vocabulary-override
  - adr/0042-native-documentation-charter
  - guides/consumer-setup
---

# ADR-0102: A charter can add page types and kinds

## Status

Accepted (2026-12-30), by the maintainer's merge of the pull request for
[#278](https://github.com/open-kitty/doc-kitty/issues/278). It extends the
`vocabulary` axis of [ADR-0042](0042-native-documentation-charter.md) and the
override rules of [ADR-0031](0031-vocabulary-override.md).

## Context

`type` and `kind` are open vocabularies: the frontmatter gate warns about a value
it does not know and accepts it. A charter could alias or forbid a term, but it
had no way to say "this term is ours". `statuses.add` already does that for
`doc_status`.

A site with its own taxonomy therefore got one warning per page. One generated
site of 5,006 pages got 5,003 of them, and a real warning could not be found
among them. An alias to a canonical type would silence them, but it would also
throw away the type.

## Decision

1. **`vocabulary.types.add` and `vocabulary.kinds.add`** list a site's own terms:

   ```yaml
   # _meta/charter.yaml
   vocabulary:
     types:
       add: [Decision, Rule]
     kinds:
       add: [Card]
   ```

   The gate treats them as it treats canonical terms. The axes stay open: a term
   nobody added still warns and never fails.
2. **A contradiction fails at load**, with a message that names the file and the
   key. A term cannot be added when it is canonical already, when the same axis
   forbids it, or when the same axis aliases it to something else.
3. **A registered section's `type` counts as known in that section.** This covers
   the entry's `type` and its `subtypes`, from the charter or from
   `sections.yaml`. The same type on a page in another section still warns.
4. **Without `add`, nothing changes shape.** The effective charter shows an `add`
   list only when there is one.

`statuses.add` accepts a canonical status and ignores it. Issue #278 asks for an
error here: such an entry shows that the author does not know the term is reserved.

## Consequences

### Positive

- A site with its own taxonomy can reach zero warnings, so the next warning is a
  real one.
- A site that already declares section types loses warnings without any change.

### Negative

- `statuses.add` and the two new lists treat a canonical value differently.

### Risks

- A misspelt `type` in a section entry makes the same misspelling on that
  section's pages pass without a warning.

## Alternatives considered

### Option A: close the vocabulary once a charter adds terms

An unknown term would then fail. That breaks sites that rely on the open
vocabulary of [ADR-0009](0009-finalize-metadata-contract.md).

### Option B: only the section rule

It needs no new key, but it cannot declare a `kind`, or a type that is used
across sections.

## References

- [#278](https://github.com/open-kitty/doc-kitty/issues/278)
- [Governable dimensions](../context/convention.md#governable-dimensions)
