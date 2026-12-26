---
section: Documentation
---

- **Installing with a workflow's `GITHUB_TOKEN` is verified for another
  repository.** Before, the README, the consumer setup guide and the releasing
  page said it was not verified yet. Now they cite the open-kitty/open-kitty-design
  CI run of 2026-12-25
  ([run 51845390129](https://github.com/open-kitty/open-kitty-design/actions/runs/51845390129)),
  which installed the toolkit with only `GITHUB_TOKEN` and `packages: read`, and
  drop the PAT fallback for that case. A fork pull request is still not
  verified, and the pages say so.
