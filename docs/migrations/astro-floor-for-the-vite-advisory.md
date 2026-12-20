---
title: Astro floor for the Vite advisory
description: The toolkit requires astro 7.4.13 or later, so a site meeting its peers cannot resolve a Vite in the critical dev-server advisory; how to fix an old lockfile.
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
(`^8.3.8`) leaves those releases out. A site that meets the toolkit's peers
therefore cannot resolve an affected Vite.

A fresh install already resolves a fixed Vite. Only a lockfile written before
the fix (an `astro` below 7.4.13 locked together with Vite 8.3.0 to 8.3.6) still
holds an affected release.

## What your package manager does

- **npm** upgrades `astro` when your `package.json` range allows 7.4.13 or
  later (for example `^7.4.0`). With an exact older pin (`"astro": "7.4.0"`) it
  refuses to install the toolkit (`ERESOLVE`) until you raise the pin.
- **pnpm** installs the toolkit and keeps your locked `astro` and Vite. Only
  `pnpm peers check` reports the unmet `astro` peer, so the floor alone does not
  fix an existing pnpm lockfile: follow the steps below, and run
  `pnpm peers check` in CI to catch it.

## Upgrade a pnpm lockfile

1. Check what your lockfile resolves:

   ```sh
   pnpm why vite
   ```

   If it shows a Vite from 8.3.0 to 8.3.6, continue.
2. Raise `astro` and update the lockfile in one step:

   ```sh
   pnpm add astro@^7.4.13
   ```

   This installs the newest `astro` 7 release the range allows, which can be
   later than 7.4.13.
3. Check that the peers are met and Vite is fixed:

   ```sh
   pnpm peers check
   pnpm why vite
   ```

No pnpm `overrides` entry is needed for this advisory: the `astro` floor carries
the fix, and you can drop a `vite` override that you added only for it.
