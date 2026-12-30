**You can now add your own frontmatter fields, link pages to their source on a self-hosted git server, and do more from a theme package. This release also fixes a rare search problem, and for that fix you need to update Pagefind in your own lockfile.**

In rare builds, Pagefind 1.5.2 could leave a search file empty or cut off, even though the build succeeded. Pagefind 1.6.0 fixes this. Run the command for your package manager:

- pnpm: `pnpm update --depth Infinity pagefind`
- npm: `npm update pagefind`

**Exception:** stay on Pagefind 1.5.2 if you build on an x64 Linux machine whose processor lacks BMI2. Version 1.6.0 crashes there.

Nothing else needs changing. The new features do nothing until you use them:

- [Add your own frontmatter fields](docs/guides/consumer-setup.md#4-srccontentconfigts--register-the-collections) without rebuilding the schema.
- [Add your own `:::block`](docs/guides/consumer-setup.md#optional-your-own-directives) with a plugin, without forking the toolkit.
- [Show source links](docs/guides/consumer-setup.md#page-formats-and-the-source-link) for any git server.
- [Turn off the collapsible outline](docs/architecture/collapsible-toc-rail.md#turning-it-off), for example when a plugin brings its own.
- [Use the logo in a custom footer, preload fonts and set heading sizes](docs/architecture/theming.md#a-theme-in-its-own-package) from a theme package.
