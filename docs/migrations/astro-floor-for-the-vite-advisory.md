---
title: Astro floor for the Vite advisory
description: The toolkit now requires astro 7.4.13 or later, so a site cannot keep a Vite release inside the critical dev-server advisory; how to upgrade an existing lockfile.
doc_status: active
updated: 2026-12-20T00:00:00Z
type: Migration
kind: How-To
authors:
  - process:claude-code
tags: [migration, security, dependencies]
related:
  - guides/consumer-setup
---

# Astro floor for the Vite advisory

The toolkit's `astro` peer range is now `>=7.4.13 <8` (it was `>=7.2.10 <8`).
Vite releases `>=8.3.0 <8.3.7` carry a critical advisory: a dev server exposed
on the network permits remote code execution. Your site resolves Vite through
`astro`, and `astro` 7.4.13 is the first release whose own Vite range
(`^8.3.8`) leaves those releases out. With the new floor, a site that satisfies
the toolkit's peers cannot resolve an affected Vite.

A fresh install already resolves a fixed Vite. Only a lockfile written before
the fix (an `astro` below 7.4.13 locked together with Vite 8.3.0 to 8.3.6) still
holds an affected release.

## Upgrade

1. Check what your lockfile resolves:

   ```sh
   pnpm why vite
   ```

   If it shows a Vite from 8.3.0 to 8.3.6, continue.
2. Raise `astro` in your `package.json` to `^7.4.13` or later, then update it:

   ```sh
   pnpm update astro
   ```

3. Check that the peers are met and Vite is fixed:

   ```sh
   pnpm peers check
   pnpm why vite
   ```

npm refuses to install this toolkit next to an `astro` below 7.4.13
(`ERESOLVE`). pnpm installs it and leaves your locked `astro` and Vite in place;
only `pnpm peers check` reports the unmet `astro` peer. Run that check in CI to
catch it.

No pnpm `overrides` entry is needed: the `astro` floor carries the fix, and you
can drop a `vite` override that you added only for this advisory.
