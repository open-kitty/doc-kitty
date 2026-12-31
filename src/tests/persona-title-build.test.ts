/**
 * A Persona page has its title on every theme (#621). `PageTitle` leaves the title out
 * there because the Persona layout draws it, so that layout has to be in use without
 * the bundled Spec Kitty theme too. Read from real built HTML.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildChromeFixture } from './fixtures/chrome/harness.mjs';

const BUILD_TIMEOUT = 240_000;
const PERSONA = 'context/audience/reader/index.html';
const OWN_LAYOUT = '/src/layouts/OwnPersona.astro';

const persona = (request: Parameters<typeof buildChromeFixture>[0]): string => {
  const build = buildChromeFixture(request);
  expect(build.status, build.output).toBe(0);
  return readFileSync(path.join(build.dist, PERSONA), 'utf8');
};
const headings = (html: string): string[] => html.match(/<h1\b[\s\S]*?<\/h1>/g) ?? [];

describe('the title of a Persona page', () => {
  it.each([
    ['no theme', null],
    ['a theme that names no Persona layout', { name: 'acme', tokens: { '--dk-color-accent': '#0a5' } }],
  ])(
    'is its one h1, on the card, with %s',
    (_name, theme) => {
      const html = persona({ options: { theme } });
      expect(headings(html)).toHaveLength(1);
      expect(headings(html)[0]).toMatch(/class="dk-passport__name[^"]*"[^>]*id="_top"[^>]*>Reader</);
      expect(html).toContain('Reads the fixture.');
    },
    BUILD_TIMEOUT,
  );

  it(
    "is the hero's alone on a page with Starlight's `hero`",
    () => {
      const html = persona({
        options: { theme: null },
        files: {
          'docs/context/audience/reader.md':
            '---\ntitle: Reader\ndescription: Reader fixture page.\ndoc_status: active\nupdated: 2026-10-31T00:00:00Z\n' +
            'kind: Persona\nrole: Reads the fixture.\ngoals:\n  - Understand the chrome.\nhero:\n  tagline: A tagline\n---\n\nThe persona.\n',
        },
      });
      expect(headings(html)).toHaveLength(1);
      expect(headings(html)[0]).toContain('data-page-title');
      expect(html).toMatch(/<p class="dk-passport__name[^"]*"[^>]*>Reader<\/p>/);
    },
    BUILD_TIMEOUT,
  );

  it(
    "comes from the theme's own Persona layout when it has one",
    () => {
      const html = persona({
        options: { theme: { name: 'acme', layouts: { Persona: OWN_LAYOUT } } },
        files: { [OWN_LAYOUT.slice(1)]: '---\n---\n<h1 id="_top">Own title</h1>\n<slot />\n' },
      });
      expect(headings(html)).toEqual(['<h1 id="_top">Own title</h1>']);
      expect(html).not.toContain('dk-passport');
    },
    BUILD_TIMEOUT,
  );
});
