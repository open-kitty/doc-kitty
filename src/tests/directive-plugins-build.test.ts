/**
 * A site's own directive plugin in a real build (ADR-0101), written as an adopter would:
 * a file outside the toolkit that uses only the public `markdown.directivePlugins`.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildChromeFixture, REPO_ROOT } from './fixtures/chrome/harness.mjs';

const BUILD_TIMEOUT = 240_000;

// Reads its page's frontmatter without a guard, a field the schema does not declare
// included, and adds a glossary term the page's source has only as an attribute. So the
// used-terms list can name that term only if the re-derive ran this plugin, and gave it
// the page's frontmatter as written.
const PLUGIN = `
export default function recipes({ prefix }) {
  return (tree, file) => {
    const { kind, cuisine } = file.data.astro.frontmatter;
    const label = kind.toLowerCase() + '-' + cuisine?.toLowerCase();
    for (const node of tree.children) {
      if (node.type !== 'containerDirective' || node.name !== 'recipe') continue;
      node.data = { hName: 'section', hProperties: { className: [prefix + 'recipe'], 'data-label': label } };
      if (cuisine) node.children.push({ type: 'paragraph', children: [{ type: 'text', value: 'Needs ' + node.attributes.needs + '.' }] });
    }
  };
}
`;
const PAGE = `---
title: Recipe
description: A page with a site-defined block.
doc_status: active
updated: 2026-12-30T00:00:00Z
kind: Guide
cuisine: Thai
---

:::recipe{needs="cargo"}
Mix and wait.
:::

:::unknown
An unclaimed block.
:::

:::tip
A native aside.
:::
`;
const config = readFileSync(path.join(REPO_ROOT, 'src/tests/fixtures/chrome/astro.config.mjs'), 'utf8')
  .replace("import { defineConfig }", "import recipes from './recipes.mjs';\nimport { defineConfig }")
  .replace("  markua: true,", "  markua: true,\n  markdown: { directivePlugins: [[recipes, { prefix: 'acme-' }]] },");
const files = { 'recipes.mjs': PLUGIN, 'astro.config.mjs': config, 'docs/guides/recipe.md': PAGE };

function buildPage(request: Parameters<typeof buildChromeFixture>[0]): string {
  const build = buildChromeFixture(request);
  expect(build.status, build.output).toBe(0);
  const html = readFileSync(path.join(build.dist, 'guides/recipe/index.html'), 'utf8');
  expect(html).toMatch(/<section class="acme-recipe" data-label="guide-thai">\s*<p>Mix and wait\.<\/p>/);
  expect(html).toMatch(/<aside[^>]*class="starlight-aside starlight-aside--tip"/);
  return html;
}

describe('a site directive plugin, built', () => {
  it(
    'renders with Markua and the glossary on, and the term it adds is linked and listed',
    () => {
      const html = buildPage({ files });
      expect(html).toMatch(/<aside class="dk-callout dk-callout--generic">/);
      expect(html).toMatch(/Needs <a[^>]*data-glossary-term[^>]*>cargo<\/a>/);
      expect(html).toContain('dk-panel--glossary');
    },
    BUILD_TIMEOUT,
  );

  it(
    'renders with Markua and the glossary off',
    () => {
      const html = buildPage({ files: { ...files, '.contextive/definitions.yaml': null }, options: { markua: false } });
      expect(html).toContain('Needs cargo.');
      expect(html).not.toContain('dk-callout--generic');
    },
    BUILD_TIMEOUT,
  );
});
