**This release fixes a rare search problem and gives you more supported ways to extend your site. For the search fix, you need to update Pagefind in your own lockfile.**

In rare builds, Pagefind 1.5.2 could leave a search file empty or cut off, even though the build succeeded. Pagefind 1.6.0 fixes this. Run the command for your package manager:

- pnpm: `pnpm update --depth Infinity pagefind`
- npm: `npm update pagefind`

**Exception:** stay on Pagefind 1.5.2 if you build on an x64 Linux machine whose processor lacks BMI2. Version 1.6.0 crashes there.

Two groups may see new messages:

- **Your `_meta/charter.yaml` has `sections`:** run `dockitty-validate-frontmatter`. It now checks each page's `type` against those sections. A mismatch is a warning. A page without a `type` fails if its section's type is forbidden. Correct the `type` of the page or the section.
- **Your theme fills a slot that nothing renders:** the build now names it. Remove that component, or use [a rendered slot](docs/architecture/theming.md#the-slot-surface).

Everyone else needs to change nothing more. You can now:

- Add your own [frontmatter fields](docs/guides/consumer-setup.md#4-srccontentconfigts--register-the-collections), [`:::block`](docs/guides/consumer-setup.md#optional-your-own-directives), and [page types and kinds](docs/guides/consumer-setup.md#8-govern-your-docs--the-documentation-charter).
- Link pages to their source on [any git server](docs/guides/consumer-setup.md#page-formats-and-the-source-link), and list [your own JSON routes](docs/guides/consumer-setup.md#list-your-own-machine-routes) for agents.
- Do more [from a theme package](docs/architecture/theming.md#a-theme-in-its-own-package), and [turn off the collapsible outline](docs/architecture/collapsible-toc-rail.md#turning-it-off).
- Check which [extension points](docs/guides/consumer-setup.md#extension-points) are supported.

If your site advertises the MCP server, rebuild it to link the [install that needs no token](docs/guides/mcp-server-quickstart.md#install-from-the-github-release).
