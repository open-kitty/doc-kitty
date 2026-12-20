---
section: Security
---

- **A site that meets the toolkit's peers can no longer resolve a Vite release inside the critical dev-server advisory (#506).**
  Before, the `astro` peer accepted `>=7.2.10 <8`, so a site could keep an
  older `astro` with Vite 8.3.0 to 8.3.6 (remote code execution through a
  network-exposed dev server), and each site patched it with its own
  override. Now the peer is `>=7.4.13 <8`: `astro` 7.4.13 is the first release
  whose Vite range leaves the affected releases out. npm upgrades `astro` or,
  with an exact older pin, refuses the install; pnpm keeps a locked older
  `astro` and reports it only in `pnpm peers check`, so run
  `pnpm add astro@^7.4.13` on such a lockfile. See
  [Astro floor for the Vite advisory](docs/migrations/astro-floor-for-the-vite-advisory.md).
