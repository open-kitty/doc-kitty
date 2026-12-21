---
section: Added
---

- **`llms.txt` takes a preamble (#265).** Before, `llmsTxtRoute` wrote the
  title, the summary and the index, and a site that wanted to add prose, such
  as a version stance, had to wrap the route. Now the `preamble` option writes
  Markdown, inline or read from `{ file }` relative to the site root, right
  after the summary. Without it the output is unchanged.
