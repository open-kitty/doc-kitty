---
section: Changed
---

- **A consumer's `starlight.head` adds to the toolkit's head entries instead of
  replacing them (#295).** Before, setting `starlight.head` replaced the
  toolkit's entries, so the table-of-contents rail flashed on load and a
  theme's font links were lost, without a warning. Now the consumer's entries
  are added after the toolkit's, and an entry identical to one of the toolkit's
  is listed once. `starlight.head` can no longer remove the toolkit's entries:
  a site that set it to leave out the inline pre-paint script (for example
  under a Content Security Policy without `unsafe-inline`) or a theme's font
  link (for example to self-host fonts) now gets them again. An entry copied
  from an earlier guide is deduplicated only when it is identical, tag,
  attributes and content.
