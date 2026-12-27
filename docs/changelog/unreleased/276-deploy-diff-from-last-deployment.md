---
section: Fixed
---

- **A code change is deployed even when a later push replaces its waiting
  deploy (#276).** Before, the deploy workflow diffed each push against its own
  previous commit. The `pages` group keeps one pending run, so a push that
  touched only repository Markdown (`agents/`, root files) could replace a code
  deploy that was still waiting, skip the build, and leave the code change
  undeployed until the next deployable push. Now the path filter diffs from the
  last successful Pages deployment to the pushed commit, and deploys anyway when
  that deployment is unknown or is not in the pushed history.
