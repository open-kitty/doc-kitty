---
section: Fixed
---

- **A consumer's `starlight.head` no longer drops the toolkit's head entries
  (#295).** Before, setting `starlight.head` replaced them, so the
  table-of-contents rail flashed on load and a theme's font links were lost,
  without a warning. Now the consumer's entries are added after the toolkit's,
  and an entry identical to one of the toolkit's is listed once.
