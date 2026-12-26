# Lens: Persona default (#3) and diagram tokens (#5) — analyst-annie, read-only

Repo: /home/user/doc-kitty (HEAD as checked out 2026-12-26). No repo files edited.

## Part A — should `kind: Persona` → Persona.astro be a toolkit default?

**Recommendation: YES. Register it as a base kind in `src/lib/manifest.ts` `BASE_KIND_LAYOUTS`, beside Hub and Specification. Do not put it in `DEFAULT_LAYER`.** Also move the two brand-only rules the card relies on into the neutral component sheet.

### How layouts resolve
- `DEFAULT_LAYER` (src/lib/theme.ts:353-356) carries only tokens and customCss.
- `mergeLayers` folds `layouts` with per-key last-wins (theme.ts:444). `resolveTheme` always prepends DEFAULT_LAYER, including the no-theme path (theme.ts:460-466).
- `generateManifestSource` builds `{ ...BASE_KIND_LAYOUTS, ...resolved.layouts }` (src/lib/manifest.ts:137-141). BASE_KIND_LAYOUTS has only Hub and Specification (manifest.ts:86-91). `resolveLayout` falls back to Default (manifest.ts:180-185).
- `MarkdownContent.astro:53,66,98` wraps the content in `resolveLayout(kind)`. `kind-layouts.ts` delegates to the manifest.
- Precedent: ADR-0062 made Specification a base kind "on by default; a theme maps it to Default to opt out" (docs/adr/0062-…md:60-67; manifest.ts:88-90). docs/architecture/theming.md:272-273 names Hub and Specification as the base kinds. ADR-0011 says Persona is in-frame (adr/0011:43,77).
- The Spec Kitty theme supplies the only Persona mapping (src/themes/spec-kitty/index.ts:131-134).

### A Persona page with no mapping is broken today, not just plain
- `PageTitle.astro:87` sets `isPersona = data.kind === 'Persona'` unconditionally, whatever the theme. Lines 100, 118 and 121 then drop the hero, Starlight's `<h1>`/`#_top`, and the band (doc comment at :19-24). The comment assumes Persona.astro always supplies the h1.
- With no theme mapping, kind Persona falls back to `Default.astro`, which is only `<slot />`.
- Result: an unthemed (or openKittyTheme-without-mapping) Persona page has **no h1, no title and no `#_top` skip-link target**. That fails WCAG 2.4.6/1.3.1 and leaves the skip link dangling. Evidence is static: no unthemed build exists here. The unthemed chrome dist (`CHROME_DISTS.unthemed`, src/tests/fixtures/chrome/harness.mjs:40) includes `context/audience/reader.md` (kind Persona), but no spec checks it. The UNTHEMED_LANE runs only metadata/footer/print specs (playwright.config.ts:72-74). My attempt to build it from the scratchpad failed on Astro path resolution outside the workspace.
- Every built Persona page found uses a theme that maps Persona: the chrome dists (specKittyTheme) and the consumer fixture (pressTheme extends the brand). Each has exactly one h1, `.dk-passport__name#_top`.
- **Retiring specKittyTheme (item 6, after item 7) turns this latent bug into a live one**, unless openKittyTheme maps Persona or the toolkit does.

### Is Persona.astro neutral?
- It uses only `--dk-*` tokens (Persona.astro:165-255): accent, border, surface-1, text, text-strong, font-display, weight-display (with fallback 800), radius-md/lg, shadow-lg, space-*, width-passport. Each has a neutral Default value, e.g. accent `#3159c4` (theme.ts:232/276), font-display = sans (theme.ts:169), width-passport = band (theme.ts:214), shadow-lg (theme.ts:206). No Spec Kitty literals. Under Default, the "yellow strip" becomes a blue accent strip.
- Two gaps: `.dk-eyebrow` (field labels) is defined only in src/themes/spec-kitty/components/brand-components.css:41. The `.dk-passport__field a` 24px target-size and focus rule is also brand-only (brand-components.css:264-275). Without the brand, the labels render as unstyled `<dt>` text and field links lose the WCAG 2.5.8 target-size rule. Move both into the always-shipped component sheet (`GLOBAL_COMPONENT_SHEETS`, theme.ts:153-156).

### What changes if Persona becomes a base kind
- Non-Persona pages: nothing. The table is per-kind, and the chrome goldens (src/tests/fixtures/chrome/golden/page.html) are the themed getting-started page.
- Themed builds: identical, because the same specifier is already mapped.
- Tests: manifest-plugin.test.ts:48-60 asserts individual keys, so adding Persona breaks nothing. Add a `Persona` base-kind case beside them. theme-merge.test.ts:25/62 and config-invariants.test.ts:117 use fixture Persona layouts and are unaffected.
- If it went in DEFAULT_LAYER instead, `resolveTheme(undefined).layouts` would become non-empty. No test asserts `{}` there; tests construct `layouts: {}` themselves (manifest-plugin.test.ts:19, sidebar-icons.test.ts:171). But this splits base-kind registration across two places, against ADR-0062. Prefer manifest.ts.
- Unthemed chrome dist: the reader page gains the passport. Nothing checks it, so add an unthemed persona h1 assertion.

## Part B — do diagram elements escape the six sentinels?

**Yes, broadly for PlantUML (every diagram type except rectangle/package). Narrowly for Mermaid (3 leaks).** Demonstrated first-hand.

### Method
- The default server is `http://localhost:8091/svg/` (src/lib/integrations/diagrams.ts:440). It was not running, and docker is unavailable. plantuml.com is blocked by the proxy (403).
- I downloaded `net.sourceforge.plantuml:plantuml:1.2026.9` from Maven Central. That is the version CI's `plantuml/plantuml-server:jetty-v1.2026.9` pins (.github/workflows/ci.yml:224). SHA1 c2598e38… matches Central's .sha1.
- I rendered samples with the repo's own `injectSkinparam` (imported via node 22 type stripping) and wrapped them the way `plantumlDocument` does (src/lib/remark/plantuml-render.ts:62-66).
- Graphviz is absent, so class/usecase/component/state used `!pragma layout smetana`. That changes layout, not colours.
- Mermaid 11.17.1 (the repo's) was rendered in the system /usr/bin/google-chrome via playwright with the exact `SENTINEL_THEME_VARIABLES`, theme base and securityLevel strict (diagrams.ts:173-232, 320-330). This is `mermaid.render` directly, not via @beoe/SVGO. SVGO's `inlineStyles` is off (diagrams.ts:388), so CSS precedence is the same.
- Escapes were measured as **computed** fill/stroke/color in Chrome, so CSS overriding attributes is accounted for. Invisible elements (0-opacity lifeline hit rects) and author colours are excluded.
- Scripts: scratchpad/render*.mjs, mermaid*.mjs, computed.mjs. SVGs are in scratchpad/{puml,puml5,mmd,mmd2}. Raw results are in computed.txt.

### Control
- The demonstrator shape (package + rectangles + arrows, as in example/docs/architecture/plantuml-demonstrator.md:37-53) shows **zero escapes** and all six sentinels present. That confirms the D8 claim (plantuml-meta.internal.ts:112-116), but only for the shapes the preamble names (:143-159). The other in-repo PlantUML fixture uses ArchiMate author colours (diagram-contrast-fixture.md:128-138).

### PlantUML escapes (renderer-default literals, 1.2026.9)
- **Sequence:** participant/actor/database/boundary/control/entity/collections/queue head and tail boxes `#E2E2F0` with `#181818` border. The entity/control glyph is `#181818`. Lifelines are `#181818` (dashed). Activation bars are `#FFFFFF`/`#181818`. Notes are `#FEFFDD`/`#181818`. The `== divider ==` is `#EEEEEE` with `#000` rules. alt/group/ref fragment header tabs are `#EEEEEE` with `#000` frames. Message arrows and text are themed.
- **Class:** class/interface/abstract/enum/annotation boxes `#F1F1F1`/`#181818`, plus separators. Spot circles are chromatic: C `#ADD1B2`, I `#B4A7E5`, A `#A9DCDF`, E `#EB937F`, @ `#E3664A`. Visibility icons: `#038048` stroke, `#F24D5C`/`#C82930`. Notes `#FEFFDD`. The package is themed.
- **Activity:** actions and if/while diamonds `#F1F1F1`/`#181818`. Start/stop `#222`. Fork bars `#555`. Notes `#FEFFDD`. Swimlane/partition rules `#000`. Arrows are themed.
- **Use case:** use-case ellipses `#F1F1F1`/`#181818`. Actor stick figures `#181818`. Notes `#FEFFDD`.
- **Component:** component, interface circle, database, node, cloud, frame and folder all `#F1F1F1`/`#181818`. The `package` skinparam does not cover node/cloud/frame/folder. Notes `#FEFFDD`.
- **State:** states and composite states `#F1F1F1`/`#181818`. Start/end `#222`. Choice diamond `#F1F1F1`. Fork bar `#555`. Notes `#FEFFDD`.
- **Dark mode consequence:**
  - Text stays themed (`--dk-diagram-node-text` = `#dbe1ea` dark, theme.ts:293) while the fills stay light.
  - `diagramLabelContrast` pins labels to black or white only inside `<g class="entity">` blocks (src/lib/rehype/diagram-label-contrast.ts:347-348,417). Running it on the rendered SVGs pins 7/13 class, 8/11 component, 6/8 state and 4/7 use-case labels, but **0 sequence and 0 activity labels**.
  - So in dark mode, sequence participant labels are about 1.03:1 on `#E2E2F0`. Notes are 1.29:1 on `#FEFFDD`. Activity actions are 1.16:1 on `#F1F1F1`. All fail WCAG 1.4.3.
  - Lifelines `#181818` on dark surfaces are 1.05–1.1:1, failing 1.4.11.
  - Even the pinned diagrams render as glaring light boxes on a dark page.

### Mermaid escapes (build mode, with the sentinel themeVariables)
- flowchart: none. class: none.
- **sequence:** the async/open arrowheads (`-)`/`--)`) use markers `stickTopArrowHead` and `stickBottomArrowHead`, which Mermaid hard-codes as `stroke="black"` (mermaid sequenceDiagram chunk, `.attr("stroke","black")`). No themeVariable controls them.
- **state:**
  - Composite-state inner fill is `#f4f4f4`: `compositeBackground` falls back to `background`, which is unpinned.
  - The concurrency divider and alt cluster are `hsl(259…)` = rgb(224,214,245): `altBackground` is derived and unpinned.
- The comment at diagrams.ts:168-172 says the greys `#666/#999/#eaeaea/#000` on sequence actors, lifelines and notes escape. Computed styles show the CSS rules override those attributes with sentinels. That comment overstates the gap: only the stick arrowhead `black` survives.
- Author colours (`box Aqua`, `rect rgb(...)`) are left literal by design.
- Client-mode `dkThemeVars()` (diagram-render.client.ts:64-80, 11 vars) was not rendered here.

### Proposed minimal extension — no new tokens needed
1. **PlantUML:** append a `<style>` block to `SKINPARAM_PREAMBLE`. I verified it on all six types plus the control: **0 escapes**, and the control keeps all six sentinels.
   ```
   <style>
   element { BackGroundColor <node-fill>; LineColor <node-border>; FontColor <node-text> }
   arrow { LineColor <edge>; FontColor <node-text> }
   package, frame, folder, node, cloud, group, partition { BackGroundColor <cluster-fill>; LineColor <node-border>; FontColor <subgraph-title> }
   </style>
   ```
   Each declaration goes on its own line in PlantUML. The working version is scratchpad/render5.mjs.
   - Caveat: a `<style>` `element` rule overrides the existing `package` skinparams. With `element`+`arrow` only, package fill and title fall back to node-fill and lose cluster-fill/subgraph-title (scratchpad/puml3). The container rule is therefore required.
   - Do not list `rectangle` there: leaf rectangles would turn cluster-fill.
   - Precedent: the data-tree path already uses `<style>` (plantuml-meta.internal.ts:170-188).
   - Untested: an author's own `skinparam` placed after the preamble, against this `<style>` block.
   - Tests to update: plantuml-meta.test.ts:76,95 assert the preamble prefix, and config parity tests.
2. **Mermaid:**
   - Pin `compositeBackground` and `altBackground` to cluster-fill in `SENTINEL_THEME_VARIABLES`. Verified: the state leaks go to 0 (scratchpad/mmd2).
   - Recolour the stick arrowheads after render. Either rewrite `stroke="black"` inside `marker[id$="stickTopArrowHead"|"stickBottomArrowHead"]` to the edge sentinel before `sentinelThemeRewrite`, or add an id-scoped `marker path{stroke:var(--dk-diagram-edge)}` rule next to `pinDiagramLabelFont` (diagrams.ts:345-366).
3. **Optional, design choice:** a seventh token, `--dk-diagram-note-fill`, would keep notes visually distinct from nodes (PlantUML `note {}`, Mermaid `noteBkgColor`). Mapping notes to node-fill needs no new token.
