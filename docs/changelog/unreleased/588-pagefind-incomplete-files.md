---
section: Fixed
---

- **Search files are no longer left empty by a successful build (#588).** Before,
  Pagefind 1.5.2 could, in rare builds, leave a file in `dist/pagefind/` empty or cut
  off, which can break search on the deployed site. Now the toolkit is built and
  tested with Pagefind 1.6.0, which fixes this. **Your own lockfile decides which
  version your site uses**, so update it with `pnpm update --depth Infinity pagefind`
  or `npm update pagefind`. Stay on 1.5.2 if you build on an x64 Linux machine whose
  processor lacks BMI2: 1.6.0 crashes there.
