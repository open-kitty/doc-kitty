# Data model: Compose Doc Kitty with Open Kitty Design

## DocKittyTheme (extended)

```ts
interface DocKittyTheme {
  // … existing: name, extends, tokens, customCss, assets, slots, layouts
  /** Deck-only styling. Package specifiers resolved from the toolkit, then from the consumer root. */
  deck?: {
    /** Token sheets, linked BEFORE dk-reveal-theme.css. */
    tokenCss?: string[];
    /** Look sheets, linked AFTER dk-reveal-theme.css. */
    customCss?: string[];
  };
}
```

**Invariants**

- `deck.*` lists are concatenated in layer order (default → brand → consumer), like `customCss`. A layer cannot remove an inherited entry. The off switch is `DeckLayout`'s explicit prop.
- No `deck.*` entry ever reaches in-frame `customCss`, `GLOBAL_COMPONENT_SHEETS` or `virtual:doc-kitty/manifest` (NFR-002).
- An entry that resolves from neither the toolkit nor the consumer root fails the build, with a message that names the theme layer (`themeOwner`) and the specifier.

## ResolvedTheme (extended)

`deck: { tokenCss: string[]; customCss: string[] }`: absolute file paths after resolution, consumed only by `virtual:doc-kitty/deck`.

## virtual:doc-kitty/deck

`export const deckTokenHrefs: string[]` and `export const deckThemeHrefs: string[]`, built from `import h from "<abs>.css?url"` lines. Only `DeckLayout` imports it.

## DeckLayout props (precedence)

`tokenCss` / `deckThemeCss` passed explicitly → used as given (`[]` = none). Absent → the theme's lists from `virtual:doc-kitty/deck`.

## BASE_KIND_LAYOUTS

`{ Hub, Specification, Persona }` → toolkit layouts. Theme `layouts` merge over them key by key, last wins.
