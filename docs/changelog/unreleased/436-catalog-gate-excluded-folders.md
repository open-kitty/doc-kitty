---
section: Changed
---
- **`dockitty-validate-catalog` skips the folders the site excludes (#436).**
  Before, the gate checked citations and `tom_classification` ids in folders
  that `exclude` leaves out of the build, so it could fail pages the build never
  sees. Now it reads `exclude` from the site config next to each root, as
  `dockitty-validate-frontmatter` does, and prints the list it applies. Two
  things a gate run may now refuse: a site config that exists but cannot be
  evaluated fails the root, and an unknown option exits 2 instead of being read
  as a root. `--astro-config <path>` names a config that is not next to the docs
  folder. See [ADR-0070](docs/adr/0070-excluded-folders.md).
