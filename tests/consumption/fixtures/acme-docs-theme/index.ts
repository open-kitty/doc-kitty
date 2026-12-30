import type { DocKittyTheme } from '@open-kitty/doc-toolkit/config';
import { specKittyTheme } from '@open-kitty/doc-toolkit/themes/spec-kitty/index.ts';

// TypeScript, because it extends a toolkit theme: Node loads a `.mjs` entry itself, and
// refuses the TypeScript file that one would import.
export const acmeTheme: DocKittyTheme = {
  name: 'acme',
  extends: specKittyTheme,
  tokens: { '--dk-radius-md': '0.3125rem' },
  customCss: ['@acme/docs-theme/theme.css'],
  assets: { logo: '@acme/docs-theme/logo.svg' },
  slots: { 'dk:site-footer': '@acme/docs-theme/components/SiteFooter.astro' },
  layouts: { Tutorial: '@acme/docs-theme/layouts/Tutorial.astro' },
};
