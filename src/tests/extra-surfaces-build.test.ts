/**
 * #595 in a real build, on the chrome fixture, which has a base path: one route is a page
 * file, one comes from an integration that stands after the preset, and one does not exist.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';
import { buildChromeFixture, REPO_ROOT } from './fixtures/chrome/harness.mjs';

const endpoint = (body: string) => `export const GET = () => new Response(${JSON.stringify(body)});\n`;
const surface = (id: string) => ({ id, path: `/api/${id}.json`, label: `The ${id}`, mediaType: 'application/json' });

/** The fixture's config with one more integration at the end, which injects a route. */
function configWithLateRoute(): string {
  const config = readFileSync(path.join(REPO_ROOT, 'src/tests/fixtures/chrome/astro.config.mjs'), 'utf8');
  const call = 'integrations: integrations({ ...options, theme: withBackdrop(theme ?? undefined) }),';
  expect(config).toContain(call);
  return config.replace(
    call,
    `integrations: [...integrations({ ...options, theme: withBackdrop(theme ?? undefined) }), {
    name: 'late',
    hooks: { 'astro:config:setup': ({ injectRoute }) => injectRoute({ pattern: '/api/late.json', entrypoint: './src/late.ts' }) },
  }],`,
  );
}

it('lists the routes that exist in the index, llms.txt and every footer, with the base path', () => {
  const build = buildChromeFixture({
    options: { extraSurfaces: ['own', 'late', 'missing'].map(surface) },
    files: {
      'astro.config.mjs': configWithLateRoute(),
      'src/pages/api/own.json.ts': endpoint('{"own":true}'),
      'src/late.ts': endpoint('{"late":true}'),
    },
  });
  expect(build.status, build.output).toBe(0);
  const read = (rel: string) => readFileSync(path.join(build.dist, rel), 'utf8');
  expect(read('api/late.json'), 'control: the late route was built').toBe('{"late":true}');

  const index = JSON.parse(read('api/index.json'));
  expect(index.version).toBe('3');
  expect(index._links.extra).toEqual(
    ['own', 'late'].map((id) => ({ id, href: `https://spec-kitty.github.io/doc-kitty/api/${id}.json`, title: `The ${id}`, type: 'application/json' })),
  );
  const llms = read('llms.txt');
  const home = read('index.html');
  for (const id of ['own', 'late']) {
    expect(llms).toContain(`The ${id}: https://spec-kitty.github.io/doc-kitty/api/${id}.json`);
    expect(home).toMatch(new RegExp(`<a href="/doc-kitty/api/${id}\\.json"[^>]*>The ${id}</a>`));
  }
  expect(JSON.stringify(index) + llms + home).not.toContain('missing.json');
}, 240_000);
