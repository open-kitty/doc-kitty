---
section: Security
---

- **The toolkit requires `astro` 7.4.13 or later, so a site cannot keep a Vite release inside the critical dev-server advisory (#506).**
  Before, the `astro` peer accepted `>=7.2.10 <8`, and a site locked to an
  older `astro` could keep Vite 8.3.0 to 8.3.6 (remote code execution through a
  network-exposed dev server), with each site patching it with its own
  override. Now the peer is `>=7.4.13 <8`: `astro` 7.4.13 is the first release
  whose Vite range leaves the affected releases out. npm refuses an older
  `astro`; pnpm reports it in `pnpm peers check`. Run `pnpm update astro` on an
  older lockfile. See
  [Astro floor for the Vite advisory](docs/migrations/astro-floor-for-the-vite-advisory.md).
