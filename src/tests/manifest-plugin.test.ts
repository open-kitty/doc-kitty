import { describe, it, expect } from 'vitest';
import { docKittyManifest, generateManifestSource, THEME_CSS_MODULE_ID } from '../lib/manifest.js';
import type { ResolvedTheme } from '../lib/theme.js';
import { emitTokenSheet, resolveTheme } from '../lib/theme.js';

/** Pull the Vite plugin the integration registers at `astro:config:setup`. */
function pluginOf(resolved: ResolvedTheme) {
  let plugin!: {
    resolveId: (id: string) => string | null;
    load: (id: string) => string | null;
  };
  docKittyManifest(resolved).hooks['astro:config:setup']!({
    updateConfig: (c: { vite: { plugins: (typeof plugin)[] } }) => {
      plugin = c.vite.plugins[0];
    },
  } as never);
  return plugin;
}

const resolved = { layouts: {}, slots: {}, assets: {}, tokens: {}, tokenSheets: [] } as unknown as ResolvedTheme;

describe('docKittyManifest theme.css module', () => {
  it('resolves and loads the theme sheet when Vite appends a query (?inline)', () => {
    const plugin = pluginOf(resolved);
    const id = `${THEME_CSS_MODULE_ID}?inline`;
    expect(plugin.resolveId(id)).toBe(id);
    expect(plugin.load(id)).toBe(plugin.load(THEME_CSS_MODULE_ID));
    expect(plugin.load(id)).not.toBeNull();
  });
});

// gherkin-authoring-aids WP06 (FR-017): `Specification` is a base kind beside
// `Hub`, on by default; a theme maps it to Default to opt out.
const SPEC_LAYOUT = '@open-kitty/doc-toolkit/layouts/Specification.astro';
const HUB_LAYOUT = '@open-kitty/doc-toolkit/layouts/Hub.astro';
const DEFAULT_LAYOUT = '@open-kitty/doc-toolkit/layouts/Default.astro';

/** The `kind → import identifier` table and `identifier → specifier` imports. */
function layoutTable(source: string): Record<string, string> {
  const imports = new Map<string, string>();
  for (const m of source.matchAll(/^import (\w+) from "([^"]+)";$/gm)) imports.set(m[1], m[2]);
  const body = /const __layouts = (\{[\s\S]*?\}|\{\});/.exec(source)?.[1] ?? '{}';
  const table: Record<string, string> = {};
  for (const m of body.matchAll(/^\s+"([^"]+)": (\w+),$/gm)) table[m[1]] = imports.get(m[2]) ?? '';
  return table;
}

describe('generateManifestSource base kinds', () => {
  it('maps Specification to the Specification layout with no theme', () => {
    expect(layoutTable(generateManifestSource(resolved)).Specification).toBe(SPEC_LAYOUT);
  });

  it('keeps Hub unchanged', () => {
    expect(layoutTable(generateManifestSource(resolved)).Hub).toBe(HUB_LAYOUT);
  });

  it('maps Persona to the Persona layout with no theme, and to a theme\'s own (#621)', () => {
    expect(layoutTable(generateManifestSource(resolved)).Persona).toBe('@open-kitty/doc-toolkit/layouts/Persona.astro');
    const themed = generateManifestSource(resolveTheme({ layouts: { Persona: '@acme/brand/Persona.astro' } }));
    expect(layoutTable(themed).Persona).toBe('@acme/brand/Persona.astro');
  });

  it('lets a theme opt out by mapping Specification to Default', () => {
    const themed = { ...resolved, layouts: { Specification: DEFAULT_LAYOUT } } as unknown as ResolvedTheme;
    const table = layoutTable(generateManifestSource(themed));
    expect(table.Specification).toBe(DEFAULT_LAYOUT);
    expect(table.Hub).toBe(HUB_LAYOUT);
    expect(generateManifestSource(themed)).not.toContain(SPEC_LAYOUT);
  });
});

describe('generateManifestSource title backdrop (ADR-0097)', () => {
  it('exports undefined when no layer sets assets.titleBackdrop', () => {
    expect(generateManifestSource(resolveTheme(undefined))).toContain('export const themeTitleBackdrop = undefined;');
  });
  it('statically imports the default art when a layer sets it', () => {
    const source = generateManifestSource(resolveTheme({ assets: { titleBackdrop: '/site/art/default.png' } }));
    expect(source).toMatch(/import (__dk_backdrop_\d+) from "\/site\/art\/default\.png";[\s\S]*export const themeTitleBackdrop = \1;/);
  });
});


describe('generateManifestSource theme logo and font preloads (#581)', () => {
  const FOOTER = { 'dk:site-footer': '@acme/brand/Footer.astro' };

  it('imports nothing extra for a theme that uses neither', () => {
    const source = generateManifestSource(resolveTheme({ assets: { logo: '@acme/brand/logo.svg' } }));
    expect(source).toContain('export const themeLogo = undefined;');
    expect(source).toContain('export const themeFontPreloads = [];');
    expect(source).not.toContain('logo.svg');
  });

  it("imports the logo for a theme's own footer", () => {
    const source = generateManifestSource(resolveTheme({ slots: FOOTER, assets: { logo: '@acme/brand/logo.svg' } }));
    expect(source).toMatch(/import (__dk_logo_\d+) from "@acme\/brand\/logo\.svg";[\s\S]*export const themeLogo = \1;/);
  });

  it('imports each font as a URL, once, with its type', () => {
    const font = '@acme/brand/body.woff2';
    const source = generateManifestSource(resolveTheme({ assets: { preloadFonts: [font, font] } }));
    expect(source.match(/body\.woff2\?url/g)).toHaveLength(1);
    expect(source).toMatch(/themeFontPreloads = \[\n {2}\{ href: __dk_font_\d+, type: "font\/woff2" \},\n\];/);
  });

  it('refuses a file that is not a font', () => {
    expect(() => generateManifestSource(resolveTheme({ assets: { preloadFonts: ['@acme/brand/fonts.css'] } }))).toThrow(/preloadFonts.*fonts\.css/);
  });
});

describe('heading size tokens (#581)', () => {
  it('bridges only the sizes a theme sets', () => {
    const sheet = emitTokenSheet(resolveTheme({ tokens: { '--dk-text-h2': '1.75rem' } }));
    expect(sheet).toContain('--sl-text-h2: var(--dk-text-h2);');
    expect(sheet).not.toContain('--sl-text-h1');
  });
});
