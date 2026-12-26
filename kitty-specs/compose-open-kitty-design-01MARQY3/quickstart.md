# Quickstart: verify the Mission

1. **Licence cleanup.** `grep -rn Swansea --exclude-dir=node_modules --exclude-dir=kitty-specs --exclude=CHANGELOG.md .` prints nothing, and `pnpm test` passes the chrome-baseline goldens.
2. **Persona.** Build a site with no theme and one `kind: Persona` page. The page has an `<h1>` and the passport card.
3. **Diagrams.** Run the build-lane diagram guard. It reports 0 non-sentinel literal colours across the 6 PlantUML and 4 Mermaid samples.
4. **Deck field.** In the example site, delete the theme imports from the deck route (or the route itself, once injection lands) and build. The decks link the theme's token sheets before `dk-reveal-theme.css` and its `deck.css` after it. In-frame CSS is byte-identical (`assert-chrome-artifacts.mjs`).
5. **Neutrality.** `node -e "const p=require('./src/package.json');console.log(JSON.stringify({...p.dependencies,...p.peerDependencies}))"` names no brand package, and the consumption test passes.
