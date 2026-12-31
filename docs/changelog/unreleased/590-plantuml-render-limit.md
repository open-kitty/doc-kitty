---
section: Changed
---

- **A PlantUML diagram gets 20 seconds to render during a build (#590).**
  Before, a request to the PlantUML server failed the build after 10 seconds,
  which happened now and then on large sites. Now the limit is 20 seconds. A
  server that cannot be reached still fails at once.
