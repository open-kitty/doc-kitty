---
title: Command paths stay inside the project
description: From 0.10.0 every dockitty command refuses a path argument outside the project root; a site run from site/ on ../docs adds --root .. to its gates.
doc_status: active
updated: 2026-12-27T00:00:00Z
type: Migration
kind: How-To
authors:
  - process:claude-code
tags: [migration, upgrade, cli, paths, breaking]
related:
  - guides/consumer-setup
---

# Command paths stay inside the project

From toolkit 0.10.0, every `dockitty-*` command keeps the paths it reads and
writes inside the project root. The project root is the working directory, or
the folder you pass with `--root`. A path argument that leads outside stops the
command with exit 2, and the command reads and writes nothing. Before, most
commands followed their arguments wherever they led, so a mistyped path could
reach files outside the project. `dockitty-export-okf --out ../somewhere`, for
example, emptied that folder before it wrote the bundle.

A site whose gates name only paths inside the folder they run in changes
nothing. The [changelog](../changelog/releases.md) has the full entry, and
[Paths stay inside the project](../guides/consumer-setup.md#paths-stay-inside-the-project)
has the rule.

## Check whether you are affected

You are affected if a `dockitty-*` command in your scripts or CI names a path
outside the folder it runs in. Look for these:

- the command runs from `site/` (`pnpm --dir site exec …`, or a script in
  `site/package.json`) and names `../docs`, `../features` or any other `../`
  path, as in the
  [docs outside the site project](../guides/consumer-setup.md#docs-outside-the-site-project)
  layout;
- an argument is an absolute path elsewhere, such as a temp folder;
- an argument goes through a symlink that points out of the project, a folder
  symlink or a link to a file that does not exist yet.

To find out for certain, run your gates on 0.10.0. An affected command exits 2
with a message like this, which names the argument:

```text
<root> ../docs is outside the project root /home/you/repo/site. Run the command from the project root, or pass --root <dir>.
```

## Add `--root ..` to the gates you run from `site/`

When your docs sit next to the site project, pass `--root ..` to every command
that names a path in the repository. Each command takes its own `--root`, so a
script that chains commands passes it to each one:

```json
{
  "scripts": {
    "validate": "dockitty-validate-frontmatter ../docs --astro-config astro.config.mjs --root .. && dockitty-check-links ../docs --astro-config astro.config.mjs --root .."
  }
}
```

Relative paths still resolve against the folder the command runs in, so
`../docs`, `--exclude ../docs/…` and `--astro-config astro.config.mjs` stay as
they are; `--root ..` only says that they may lead up to the repository. A
command that names only paths inside `site/`, such as
`dockitty-assert-no-broken-links dist`, needs no change. Give `--root` once per
command: a second one is refused.

## Feature pages run from `site/`

`dockitty-generate-feature-pages` already had `--root`, and its other paths are
relative to that root. Its paths must now stay inside it. If you ran it from
`site/` with `--sources ../features --source-root ..`, pass `--root ..` and give
the paths relative to the repository instead:

```sh
pnpm --dir site exec dockitty-generate-feature-pages --root .. \
  --sources features --docs site/docs --astro-config astro.config.mjs \
  --section behaviour
```

`--source-root` defaults to `--root`, so drop it. `--astro-config` stays relative
to the folder you run in. The
[feature pages guide](../guides/consumer-setup.md#optional-gherkin-feature-pages)
has the full command.

## What stays as it was

- `dockitty-skills --target <dir>` still installs into any folder you name. Its
  `--harness` roots must stay inside `--root`.
- `dockitty-read-pack` confines its paths to the repository root, as before:
  `--repo-root`, or `--root`, but not both.
- A project you reach through a symlink works as before: paths are compared
  after symlinks are resolved.
