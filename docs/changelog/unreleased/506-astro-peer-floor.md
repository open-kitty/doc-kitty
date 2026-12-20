---
section: Breaking
---

- **The `astro` peer floor rises from 7.2.10 to 7.4.13 (#506).** Before, any
  `astro` from 7.2.10 was accepted. Now a site on `astro` 7.2.10 to 7.4.12 must
  upgrade it; npm refuses the install with an exact older pin. The steps are in
  [Astro floor for the Vite advisory](docs/migrations/astro-floor-for-the-vite-advisory.md).
