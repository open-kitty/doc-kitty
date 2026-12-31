/**
 * DocKitty — the merged virtual manifest transport (Mission M2, ADR-0013/0015,
 * research.md Decision 1, spec C-006).
 *
 * This module is the BUILD-TIME transport that carries the resolved theme's
 * `kind → layout` and `dk:slot → component` maps to the render-time carriers.
 * It is an Astro integration, not browser code: at `astro:config:setup` it
 * registers a Vite plugin that serves two generated virtual modules —
 *
 *   - `virtual:doc-kitty/manifest`  — a JS module that STATICALLY imports each
 *     resolved `.astro` path and exports a SYNCHRONOUS `resolveLayout(kind)`
 *     (map lookup, `Default` fallback) plus `slotComponents`. Because every
 *     path is a real top-level `import`, render-time resolution is a plain
 *     synchronous object lookup — there is NO runtime dynamic `import(path)`
 *     (C-006). This is the same mechanism Starlight uses for `virtual:starlight/*`,
 *     so it is proven on the pinned astro@5.18.2 / @astrojs/starlight@0.32.6.
 *   - `virtual:doc-kitty/theme.css` — the generated token sheet (WP01's
 *     `emitTokenSheet`), served as a virtual CSS module so `config.ts` can add
 *     it to `customCss` before the brand/consumer sheets (seam 2). Only
 *     referenced on the themed path; the no-theme build never imports it.
 *
 * The manifest also carries the Sidebar carrier's custom body (ADR-0075), imported
 * only on a site that opted in: its scoped CSS follows the module graph, so an import
 * anywhere every site loads would put that CSS on all of them.
 *
 * The single `MarkdownContent` import site keeps calling `resolveLayout(kind)`
 * with the exact M1 synchronous signature, so the layout-resolution call site is
 * unchanged (ADR-0015 decision 1, seam 1). Per-carrier slot resolution reads
 * `slotComponents` (WP03 wires the carriers).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { AstroIntegration } from 'astro';
import { createBuildState, type BuildState } from './build-state.js';
import { chromeOptions } from './chrome-options.js';
import { DEFAULT_TABLE_STACK_BELOW, emitPrintTokenSheet, emitTableStackSheet, emitTokenSheet, type ResolvedTheme } from './theme.js';

/** The generated JS manifest module the carriers import from. */
export const MANIFEST_MODULE_ID = 'virtual:doc-kitty/manifest';
/** The generated token-sheet CSS module `config.ts` layers into `customCss`. */
export const THEME_CSS_MODULE_ID = 'virtual:doc-kitty/theme.css';
/**
 * The stacked-table sheet (ADR-0098): a container query whose breakpoint is the
 * theme's `--dk-table-stack-below`, written in at build time. Added to every
 * site's `customCss`, right after the component sheet.
 */
export const TABLES_CSS_MODULE_ID = 'virtual:doc-kitty/tables.css';
/**
 * The generated print-token fallback (`emitPrintTokenSheet`, #386). Imported by
 * `print/print.client.ts`, so it rides the same module graph as `print.css`, and only
 * on a site with the print layer on (`PrintLayer`); served on the themed AND the
 * no-theme path (the Default catalog is a resolved theme too).
 */
export const PRINT_TOKENS_CSS_MODULE_ID = 'virtual:doc-kitty/print-tokens.css';

/**
 * An Astro layout component the carrier renders around the content slot — the
 * default-export type of an `.astro` file.
 */
export type LayoutComponent =
  import('astro/runtime/server/index.js').AstroComponentFactory;

/**
 * The synchronous `resolveLayout` contract the generated manifest exports and the
 * `MarkdownContent` carrier calls (unchanged from M1): `kind → layout`, unknown
 * or absent → `Default`. The manifest is a BUILD-TIME virtual module with no
 * static `.d.ts` home in the toolkit sources, so `kind-layouts.ts` re-exports the
 * generated binding under this type.
 */
export type ResolveLayout = (kind: string | undefined) => LayoutComponent;

/**
 * The per-carrier slot lookup the generated manifest exports. Each carrier reads
 * the slots it hosts: `Footer` reads `dk:site-footer`, `PageTitle` reads
 * `dk:page-hero` and `dk:metadata-band`, and `Header` reads `dk:site-header`
 * (ADR-0044), rendering the theme's component in place of Starlight's header.
 *
 * Slot NAMES are checked before the manifest is generated, not here:
 * `resolveTheme` (`theme.ts`) rejects any slot outside `DK_SLOT_NAMES` while the
 * config loads (ADR-0052), and the `DkSlotName` type catches it earlier in a
 * TypeScript theme. The manifest transports what the resolved theme carries.
 */
export type SlotComponents = Partial<Record<string, LayoutComponent>>;

/**
 * Doc-kitty's own base layout registrations — package export specifiers resolved
 * from the toolkit workspace dependency, exactly like the carriers in `config.ts`.
 * `Default` is the fallback for every unknown/absent kind; `Hub` (parity with M1
 * WP04), `Specification` (gherkin-authoring-aids WP06) and `Persona` (#621) are the
 * base kinds.
 * A theme's `layouts` map merges OVER these per-kind; the `Default` FALLBACK is always doc-kitty's own because `Default`
 * is not a `kind` (ADR-0009 vocabulary), so no theme can displace the fallback.
 */
const DEFAULT_LAYOUT_PATH = '@open-kitty/doc-toolkit/layouts/Default.astro';
const BASE_KIND_LAYOUTS: Readonly<Record<string, string>> = {
  Hub: '@open-kitty/doc-toolkit/layouts/Hub.astro',
  // gherkin-authoring-aids WP06 (FR-017): on by default for `kind: Specification`;
  // a theme maps it to Default.astro to opt out.
  Specification: '@open-kitty/doc-toolkit/layouts/Specification.astro',
  // #621: `PageTitle` draws no title on a Persona page, because this layout does. It is
  // registered here so that holds on every theme, not only on one that maps the kind.
  Persona: '@open-kitty/doc-toolkit/layouts/Persona.astro',
};

/** The Sidebar carrier's body on a site that opted in (ADR-0075). */
const CUSTOM_SIDEBAR_BODY_PATH = '@open-kitty/doc-toolkit/components/sidebar/CustomSidebarBody.astro';

/**
 * The print layer (ADR-0081, #378): the print rules, the print-token fallback and the
 * force-light hook. Opt-in, so a site without it bundles none of it (SC-004).
 */
const PRINT_LAYER_PATH = '@open-kitty/doc-toolkit/components/print/PrintLayer.astro';

/**
 * The page comments block (ADR-0094). Opt-in, so a site without `feedback.comments`
 * bundles none of its markup, script or style, and no page contacts giscus.app.
 */
const PAGE_COMMENTS_PATH = '@open-kitty/doc-toolkit/components/slots/PageComments.astro';

/**
 * Whether the site renders DocKitty's sublist. The one place this is decided: the
 * carrier follows the manifest's export.
 */
function usesCustomSidebar(state: BuildState): boolean {
  return chromeOptions().sidebar.titleIsIndex || state.iconsAuthored;
}

const FONT_TYPES: Readonly<Record<string, string>> = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf' };

/** The MIME type a font preload needs: a browser skips a preload of a type it cannot use. */
function fontType(path: string): string {
  const type = FONT_TYPES[path.split('.').pop()?.toLowerCase() ?? ''];
  if (!type) throw new Error(`[dk-config] assets.preloadFonts: "${path}" is not a ${Object.keys(FONT_TYPES).join(', ')} file`);
  return type;
}

/** Render an object literal body from prepared `key: value,` lines. */
function objectLiteral(entries: string[]): string {
  return entries.length === 0 ? '{}' : `{\n${entries.join('\n')}\n}`;
}

/**
 * Generate the source of `virtual:doc-kitty/manifest` from a resolved theme.
 *
 * Emits one static `import` per UNIQUE resolved path (deduplicated), then a
 * `kind → component` table, a synchronous `resolveLayout(kind)` (Default
 * fallback), and the `slotComponents` map. Pure and deterministic, so the codegen
 * shape is provable without a build (the build then proves Vite resolves each
 * static import synchronously on the pinned toolchain).
 *
 * No-theme (degenerate) case: `resolved.layouts`/`resolved.slots` are empty, so
 * the manifest holds only the base kinds — `Hub`, `Specification` and `Persona`
 * registered, every other kind → `Default`, no slot overrides.
 *
 * With `customSidebar` it also imports the Sidebar carrier's custom body; otherwise
 * `CustomSidebarBody` is `undefined` and the body is in no module graph. With
 * `printLayer` it imports the print layer (ADR-0081); otherwise `PrintLayer` is
 * `undefined` and neither the print client nor its sheets are in any module graph.
 * With `pageComments` it imports the page comments block (ADR-0094); otherwise
 * `PageComments` is `undefined` and the giscus loader is in no module graph.
 */
export function generateManifestSource(
  resolved: ResolvedTheme,
  {
    customSidebar = false,
    printLayer = false,
    pageComments = false,
  }: { customSidebar?: boolean; printLayer?: boolean; pageComments?: boolean } = {},
): string {
  // Theme `layouts` merge OVER the base kind registrations (per-key last-wins).
  const kindLayouts: Record<string, string> = {
    ...BASE_KIND_LAYOUTS,
    ...resolved.layouts,
  };

  // One stable import identifier per unique path (dedupe identical specifiers).
  const identByPath = new Map<string, string>();
  const importLines: string[] = [];
  const identFor = (path: string, hint: string): string => {
    const existing = identByPath.get(path);
    if (existing) return existing;
    const ident = `__dk_${hint}_${identByPath.size}`;
    identByPath.set(path, ident);
    importLines.push(`import ${ident} from ${JSON.stringify(path)};`);
    return ident;
  };

  const defaultIdent = identFor(DEFAULT_LAYOUT_PATH, 'default');

  const layoutEntries = Object.entries(kindLayouts).map(
    ([kind, path]) => `  ${JSON.stringify(kind)}: ${identFor(path, 'layout')},`,
  );
  const slotEntries = Object.entries(resolved.slots).map(
    ([slot, path]) => `  ${JSON.stringify(slot)}: ${identFor(path as string, 'slot')},`,
  );

  // FR-009 site-default share image: a theme's `assets.socialImage` is statically
  // imported here (same mechanism as the layouts/slots — a real top-level import,
  // so the asset enters Astro's build pipeline and gets a hashed, servable URL)
  // and exported as `themeSocialImage`. The Head carrier forwards it to HeadShare
  // as the terminal share-image fallback (theme socialImage → toolkit default). No
  // theme (or a theme without socialImage) → `undefined`, so the toolkit default
  // still ships (byte-identical to the no-theme path).
  const socialImagePath = resolved.assets.socialImage;
  const socialImageIdent = socialImagePath ? identFor(socialImagePath, 'social') : null;
  // ADR-0097: the theme's or site's default title backdrop, imported the same way
  // and only when set, so a site without one bundles no art.
  const titleBackdropPath = resolved.assets.titleBackdrop;
  const titleBackdropIdent = titleBackdropPath ? identFor(titleBackdropPath, 'backdrop') : null;
  // #581: the logo goes to a theme's own footer, so it is imported only with one.
  const logoPath = resolved.slots['dk:site-footer'] ? resolved.assets.logo : undefined;
  const logoIdent = logoPath ? identFor(logoPath, 'logo') : null;
  // #581: `?url` gives the same hashed URL the theme's `@font-face` rule gets.
  const fontPreloads = [...new Set(resolved.assets.preloadFonts ?? [])].map(
    (path) => `  { href: ${identFor(`${path}?url`, 'font')}, type: ${JSON.stringify(fontType(path))} },`,
  );
  const customSidebarIdent = customSidebar ? identFor(CUSTOM_SIDEBAR_BODY_PATH, 'sidebar') : null;
  const printLayerIdent = printLayer ? identFor(PRINT_LAYER_PATH, 'print') : null;
  const pageCommentsIdent = pageComments ? identFor(PAGE_COMMENTS_PATH, 'comments') : null;

  return [
    '// AUTO-GENERATED by @open-kitty/doc-toolkit manifest integration (M2). Do not edit.',
    ...importLines,
    '',
    `const __layouts = ${objectLiteral(layoutEntries)};`,
    `const __default = ${defaultIdent};`,
    '',
    '// Synchronous resolution — a plain map lookup, no dynamic import (C-006).',
    'export function resolveLayout(kind) {',
    '  return (kind && __layouts[kind]) || __default;',
    '}',
    '',
    `export const slotComponents = ${objectLiteral(slotEntries)};`,
    '',
    `export const themeSocialImage = ${socialImageIdent ?? 'undefined'};`,
    '',
    `export const themeTitleBackdrop = ${titleBackdropIdent ?? 'undefined'};`,
    '',
    `export const themeLogo = ${logoIdent ?? 'undefined'};`,
    '',
    `export const themeFontPreloads = ${fontPreloads.length === 0 ? '[]' : `[\n${fontPreloads.join('\n')}\n]`};`,
    '',
    `export const CustomSidebarBody = ${customSidebarIdent ?? 'undefined'};`,
    '',
    `export const PrintLayer = ${printLayerIdent ?? 'undefined'};`,
    '',
    `export const PageComments = ${pageCommentsIdent ?? 'undefined'};`,
    '',
  ].join('\n');
}

/**
 * ADR-0098: `--dk-table-stack-below` is read from the theme's `tokens` object at
 * build time; a container query cannot read a custom property. A theme that
 * declares it only in one of its `customCss` sheets would see no effect, so say
 * so. Best effort: a sheet this cannot resolve or read is skipped silently.
 */
export function warnStackBreakpointInCss(
  resolved: Pick<ResolvedTheme, 'tokens' | 'customCss'>,
  warn: (message: string) => void = console.warn,
  from: string = path.join(process.cwd(), 'package.json'),
): void {
  if (resolved.tokens['--dk-table-stack-below'] !== DEFAULT_TABLE_STACK_BELOW) return;
  const resolve = createRequire(from).resolve;
  for (const sheet of resolved.customCss) {
    if (sheet.startsWith('virtual:') || sheet.startsWith('@open-kitty/doc-toolkit/')) continue;
    let file: string;
    try {
      file = path.isAbsolute(sheet) ? sheet : resolve(sheet);
    } catch {
      continue;
    }
    let css: string;
    try {
      css = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    if (/--dk-table-stack-below\s*:/.test(css)) {
      warn(
        `[dk-theme] ${sheet} sets --dk-table-stack-below, which a stylesheet cannot move: the stacked-table ` +
          `breakpoint is read at build time. Set it in the theme's tokens object instead (ADR-0098).`,
      );
    }
  }
}

/**
 * The Astro integration that transports the resolved theme to the carriers.
 *
 * Registered by `defineDocKittyIntegrations` (WP02). Serves both virtual modules
 * from a single Vite plugin, mirroring Starlight's `\0`-prefixed virtual-module
 * convention. The token-sheet module is served un-prefixed with its `.css` id so
 * Vite's CSS pipeline processes it as a real stylesheet (kept separate from the
 * brand/consumer sheets — WP08's two-stylesheet invariant).
 */
export function docKittyManifest(
  resolved: ResolvedTheme,
  state: BuildState = createBuildState(),
  { printLayer = false, pageComments = false }: { printLayer?: boolean; pageComments?: boolean } = {},
): AstroIntegration {
  const themeCss = emitTokenSheet(resolved);
  const RESOLVED_MANIFEST = `\0${MANIFEST_MODULE_ID}`;
  const isThemeCss = (id: string): boolean => id.split('?')[0] === THEME_CSS_MODULE_ID;
  const printTokensCss = emitPrintTokenSheet(resolved);
  const isPrintTokensCss = (id: string): boolean => id.split('?')[0] === PRINT_TOKENS_CSS_MODULE_ID;
  const tablesCss = emitTableStackSheet(resolved);
  warnStackBreakpointInCss(resolved);
  const isTablesCss = (id: string): boolean => id.split('?')[0] === TABLES_CSS_MODULE_ID;

  // A minimal Vite plugin; its shape is checked structurally against Vite's
  // `PluginOption` at the `updateConfig({ vite })` call below (no `vite` type
  // import needed — Astro re-exports the Vite config type transitively).
  const plugin = {
    name: 'doc-kitty:manifest',
    resolveId(id: string): string | null {
      // JS manifest: \0-prefixed so no other plugin transforms it.
      if (id === MANIFEST_MODULE_ID) return RESOLVED_MANIFEST;
      // CSS sheet: keep the `.css` id (un-prefixed) so Vite treats it as CSS.
      // Any query suffix (`?inline`, `?direct`, …) still names the sheet; keep it
      // on the id so Vite applies the query's own handling in `astro dev`.
      if (isThemeCss(id) || isPrintTokensCss(id) || isTablesCss(id)) return id;
      return null;
    },
    load(id: string): string | null {
      // Generated here, not in the factory: whether an icon is authored is known only
      // after every `astro:config:setup` (see `integrations/sidebar-icons.ts`).
      if (id === RESOLVED_MANIFEST) return generateManifestSource(resolved, { customSidebar: usesCustomSidebar(state), printLayer, pageComments });
      if (isThemeCss(id)) return themeCss;
      if (isPrintTokensCss(id)) return printTokensCss;
      if (isTablesCss(id)) return tablesCss;
      return null;
    },
  };

  return {
    name: 'doc-kitty:manifest',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => {
        updateConfig({ vite: { plugins: [plugin] } });
      },
    },
  };
}
