---
title: "ADR-0096: Doc Kitty owns the Kitty Variation doctrine; Open Packs takes it from a release"
description: Doc Kitty is the one owner of the Kitty Variation doctrine, generated from its validator's vocabulary. Open Packs takes the files from a Doc Kitty release, not a hand-kept copy.
doc_status: active
updated: 2026-12-27T00:00:00Z
type: ADR
kind: ADR
authors:
  - process:claude-code
related:
  - adr/0092-ship-native-skills-in-the-toolkit
  - adr/0079-kitty-packs-through-a-charter-contract-reader
  - context/convention
---

# ADR-0096: Doc Kitty owns the Kitty Variation doctrine; Open Packs takes it from a release

## Status

Accepted (2026-12-27). Drafted on the Architect's correction of 27 December
2026, which withdraws the Architect's own earlier ruling D5 of the same day,
and accepted by the Architect. The correction and the acceptance were both
given first-hand in the Custodian Lab lander's session
(`session_01E5wJU8tSDcj5XFeug4UgvZ`) on 27 December 2026. The correction is
recorded in Wayfinder's
[source record](https://github.com/open-kitty/wayfinder/blob/4bdebfa9f51acdfdc90be0fe116f0d8c83d69381/docs/context/architect-correction-2026-12-27-kitty-variation-home.md)
(evidence, pinned to commit `4bdebfa`).

## Context

Since #503 the Kitty Variation doctrine has been held twice. Doc Kitty
generates it in `doctrine/kitty-variation/` from the vocabulary its validator
enforces. Open Packs copies those files into its `writing` pack by hand.
Nothing checks that the copies match, and on 27 December 2026 they already
differed: Doc Kitty's structural-lint policy leaves `changelog/unreleased/**`
out of frontmatter scope, and Open Packs' copy does not (#507).

No document said which copy was authoritative (open-kitty/wayfinder#132). A
first ruling (D5) placed the doctrine in Wayfinder. The Architect then
corrected it, superseding D5: "Doc Kitty owns it"
([source record](https://github.com/open-kitty/wayfinder/blob/4bdebfa9f51acdfdc90be0fe116f0d8c83d69381/docs/context/architect-correction-2026-12-27-kitty-variation-home.md)).

## Decision

1. **Doc Kitty is the one owner of the Kitty Variation doctrine.** That covers
   the styleguide, the procedures, the glossary, the anti-patterns and the
   structural-lint policy in `doctrine/kitty-variation/`. A change to what the
   convention says is made here.
2. **The files stay generated from the validator's vocabulary.** They are
   written from `src/lib/doctrine/kitty-variation.mjs` and
   `src/lib/vocabulary-core.mjs`, and the drift test keeps them in step with
   the code. So the doctrine and the toolkit that enforces it cannot drift
   apart.
3. **Open Packs takes its copy from a Doc Kitty release artefact, not by
   hand.** This is the first option of #507. How the release carries the
   files and how Open Packs takes them is settled under #507.
4. **Wayfinder holds no copy.**

## Consequences

- One holder decides what the convention says, and one process makes the
  copy that Open Packs ships.
- Until the release artefact exists, Open Packs still copies the files by hand,
  and the drift found on 27 December stays until its next copy.
- No code, file or vocabulary changes in this decision. A consumer sees no
  difference.

## Alternatives considered

- **Wayfinder as the home (the earlier ruling D5).** Withdrawn by the
  Architect on the advice of an alignment squad. The squad found that the
  convention's source, generator, validator and drift test all live in Doc
  Kitty, that a home in Wayfinder would make a third copy that nothing checks,
  and that every vocabulary change would then wait on a Wayfinder approval.
- **Open Packs as the home, with Doc Kitty consuming it.** The validator's
  vocabulary would then follow a file it does not generate.
- **A check that compares the two copies.** It would detect drift but keep two
  copies to maintain. A release artefact removes the hand-kept copy instead.
