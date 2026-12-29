---
section: Added
---

- **Source links work for self-hosted git servers (#579).** Before, a page's
  source link worked only for github.com, gitlab.com and bitbucket.org. Now
  `repository.sourceUrlTemplate`, set instead of `provider`, builds the link for any
  server from `{repo}`, `{branch}` and `{path}`. A template that could not work
  fails at config time. See [Consumer setup](docs/guides/consumer-setup.md).
