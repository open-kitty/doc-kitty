---
section: Fixed
---

- **A Persona page has its title on every theme (#621).** Before, a page with
  `kind: Persona` had no title and no `<h1>` unless the site used the bundled
  Spec Kitty theme. Now it shows the Persona card on every theme: the title, role,
  goals and responsibilities, the avatar if it has one, and its other metadata,
  such as status and date. A theme that maps `Persona` to its own
  layout keeps that layout. If you added a `layouts.Persona` entry only to work
  around this, you can remove it.
