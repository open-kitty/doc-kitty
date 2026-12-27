---
section: Breaking
---

- **Every `dockitty-*` command keeps its path arguments inside the project
  (#457).** Before, only `dockitty-tom-annex`, `dockitty-read-pack`,
  `dockitty-assert-pdf` and the `--harness` roots of `dockitty-skills` checked
  where a path led. The other commands read and wrote wherever their arguments
  pointed, so a mistyped path could reach files outside the project:
  `dockitty-export-okf --out ../somewhere`, for example, emptied that folder
  before it wrote the bundle. Now every path argument must resolve inside the
  project root: the working directory, or the folder you pass with `--root`.
  Otherwise the command exits 2 with a message that names the argument, and
  reads or writes nothing. Paths are compared after symlinks are resolved, so
  a project reached through a symlink works, and a symlink that leads out is
  refused, also one whose target does not exist yet. `dockitty-generate-feature-pages` confines its paths to its
  own `--root`. `dockitty-read-pack` keeps confining them to the repository root
  (`--repo-root`, or `--root`). `dockitty-skills --target` stays an explicit
  choice of any folder. Arguments that commands echo in a log line have their
  control characters escaped. **To upgrade:** a site whose docs sit outside the
  site project adds `--root ..` to the gates it runs from `site/`. A site that
  runs `dockitty-generate-feature-pages` from `site/` on `../features` passes
  `--root ..` and paths relative to the repository instead. See
  [the migration guide](docs/migrations/command-paths-stay-inside-the-project.md)
  and
  [Paths stay inside the project](docs/guides/consumer-setup.md#paths-stay-inside-the-project).
