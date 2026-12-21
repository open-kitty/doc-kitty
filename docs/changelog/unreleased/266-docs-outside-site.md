---
section: Documentation
---

- **A docs tree next to the site project is documented and tested (#266).**
  Before, the consumer setup guide described docs inside the site project only,
  and nothing built a `docsDir: '../docs'` site. Now the guide's "Docs outside
  the site project" lists the paths to set, and a consumption test builds that
  layout and checks the sidebar, edit and source links, `llms.txt`, the OKF
  export and the gates' `--astro-config`.
