/** #595: the `extraSurfaces` option, its checks, and the three places that list it. The real build is `extra-surfaces-build.test.ts`. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineDocKittyIntegrations, type DocKittyOptions } from '../lib/config.js';
import { resolveExtraSurfaces, type ExtraSurface } from '../lib/extra-surfaces.js';
import { DK_SERVED_SURFACES_ENV } from '../lib/internal-env.mjs';
import { machineEntryPoints } from '../lib/page-formats.js';
import { detectServedSurfaces, SURFACE_ROUTES } from '../lib/served-surfaces.js';
import { restoreInternalEnv } from './helpers/restore-internal-env.js';

vi.mock('astro:content', () => ({
  getCollection: async () => [{ id: 'guides/a', data: { title: 'A', doc_status: 'active' } }],
}));

const { agentIndexRoute } = await import('../lib/routes/agent-index.js');
const { llmsTxtRoute } = await import('../lib/routes/llms-txt.js');

restoreInternalEnv();
beforeEach(() => {
  delete process.env[DK_SERVED_SURFACES_ENV];
});

const PRODUCTS: ExtraSurface = { id: 'products', path: '/api/products.json', label: 'Products', mediaType: 'application/json' };
const PRICES: ExtraSurface = { id: 'prices', path: '/prices.csv', label: 'Prices', mediaType: 'text/csv; charset=utf-8' };

describe('resolveExtraSurfaces', () => {
  it('accepts a full entry, and an absent option', () => {
    expect(resolveExtraSurfaces([PRODUCTS, PRICES])).toEqual([PRODUCTS, PRICES]);
    expect(resolveExtraSurfaces(undefined)).toEqual([]);
  });

  it.each([...Object.keys(SURFACE_ROUTES), 'sitemap', 'okf', 'mcp', 'self'])('refuses the id of a DocKitty surface: %s', (id) => {
    expect(() => resolveExtraSurfaces([{ ...PRODUCTS, id }])).toThrow(`extraSurfaces[0].id "${id}" is the name of a DocKitty surface`);
  });

  it.each(['/rss.xml', '/api/index.json', '/sitemap-index.xml', '/okf/index.md', '/api/pages/mine.json', '/pdf/mine.pdf'])(
    'refuses the path of a DocKitty surface: %s',
    (path) => {
      expect(() => resolveExtraSurfaces([{ ...PRODUCTS, path }])).toThrow(`.path "${path}" belongs to a DocKitty surface`);
    },
  );

  it.each(['/api/[...slug].json', '/api/[id].json'])('refuses a path with a parameter: %s', (path) => {
    expect(() => resolveExtraSurfaces([{ ...PRODUCTS, path }])).toThrow('has a parameter. A link needs one real address');
  });

  it.each(['api/x.json', '/', '/api/', '//evil.example/x', 'https://evil.example/x', '/a?b', '/a#b', '/a b', '/../x', '/a/./b'])('refuses %s as a path', (path) => {
    expect(() => resolveExtraSurfaces([{ ...PRODUCTS, path }])).toThrow('must be a plain address');
  });

  it.each([
    ['a missing key', [{ ...PRODUCTS, label: undefined }], '.label must be a non-empty text on one line'],
    ['a label with a line break', [{ ...PRODUCTS, label: 'A\n## Forged' }], '.label must be a non-empty text on one line'],
    ['an unknown key', [{ ...PRODUCTS, href: '/x' }], 'unknown key "href"'],
    ['a bad media type', [{ ...PRODUCTS, mediaType: 'json' }], 'is not a media type'],
    ['a bad id', [{ ...PRODUCTS, id: 'my products' }], 'must start with a letter'],
    ['a repeated id', [PRODUCTS, { ...PRICES, id: 'products' }], 'extraSurfaces[1].id "products" is used twice'],
    ['a repeated path', [PRODUCTS, { ...PRICES, path: PRODUCTS.path }], 'is listed twice'],
    ['no array', PRODUCTS, 'must be an array'],
    ['an entry that is not an object', ['/api/x.json'], 'must be an object'],
  ])('refuses %s', (_, input, message) => {
    expect(() => resolveExtraSurfaces(input)).toThrow(message);
  });

  it('runs when the config is evaluated', () => {
    const configure = (extraSurfaces: unknown) => defineDocKittyIntegrations({ title: 'Docs', extraSurfaces } as DocKittyOptions);
    expect(() => configure([{ ...PRODUCTS, id: 'rss' }])).toThrow('[dk-config] extraSurfaces[0].id "rss"');
    expect(configure([PRODUCTS])).toBeInstanceOf(Array);
  });
});

describe('listing', () => {
  const site = new URL('https://docs.example/');
  const get = async (route: unknown) => (await (route as (ctx: { site: URL }) => Promise<Response>)({ site })).text();
  const publish = (extra: ExtraSurface[], patterns: string[]) => {
    const surfaces = detectServedSurfaces(patterns, true, false, [], extra);
    process.env[DK_SERVED_SURFACES_ENV] = JSON.stringify(surfaces);
    return surfaces;
  };
  const outputs = async (extra: ExtraSurface[], patterns: string[]) => ({
    footer: machineEntryPoints(publish(extra, patterns)),
    index: await get(agentIndexRoute({ title: 'Docs' })),
    llms: await get(llmsTxtRoute({ title: 'Docs' })),
  });

  it('puts a route that exists in all three places, and a missing one in none', async () => {
    const { footer, index, llms } = await outputs([PRODUCTS, PRICES], ['/llms.txt', '/api/products.json']);
    expect(footer.at(-1)).toEqual({ label: 'Products', path: '/api/products.json' });
    expect(JSON.parse(index)._links.extra).toEqual([
      { id: 'products', href: 'https://docs.example/api/products.json', title: 'Products', type: 'application/json' },
    ]);
    expect(llms.split('\n')).toContain('Products: https://docs.example/api/products.json');
    expect(JSON.stringify(footer) + index + llms).not.toMatch(/prices/i);
  });

  it('changes nothing when no entry has a route', async () => {
    expect(await outputs([PRODUCTS], ['/llms.txt'])).toEqual(await outputs([], ['/llms.txt']));
    expect(detectServedSurfaces([], true, false, [], [PRODUCTS])).not.toHaveProperty('extra');
  });
});
