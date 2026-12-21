---
section: Fixed
---

- **A pack README keeps a leading line of non-breaking or other Unicode space (#422).**
  Before, the pack document parser dropped such a line from the start of the
  preamble or a section as if it were blank. Now only a line of spaces and tabs
  counts as blank there, as before the parser was rewritten without a regex.
