---
section: Security
---

- **The toolkit maintains the pnpm overrides a site needs for transitive
  advisories (#506).** Before, each site found and patched advisories in
  packages that svgo and mermaid pull in on its own, because the fixes are
  outside those parents' ranges. Now the toolkit ships one set as
  `dockitty.consumerOverrides` in its `package.json`, builds its own sites with
  it, and shows it in
  [Security overrides](docs/guides/consumer-setup.md#security-overrides) for a
  site to copy into `pnpm-workspace.yaml`: `css-what` 8.1.0 or later, and
  `katex` 0.19 (0.18.2 has the fix, and katex 0.18.11 is deprecated in
  favour of 0.19). The
  `katex` override covers client-side diagrams. Build-mode diagrams run
  mermaid's own bundle, whose copy of katex no override reaches. `semver` and
  `vite` need no override: a refreshed lockfile resolves their fixes. See
  [the migration note](docs/migrations/satteri-pin-and-security-overrides.md).
