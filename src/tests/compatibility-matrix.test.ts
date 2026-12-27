/**
 * T027 (#147) — the compatibility matrix. The toolkit's peer ranges and Node
 * floor are the promise adopters install against; this test pins them so a
 * change is deliberate and lands with a changelog entry and a migration note
 * (docs/migrations/). Update the expected values here only together with those.
 */
import { describe, it, expect } from 'vitest';
import toolkit from '../package.json' with { type: 'json' };
import root from '../../package.json' with { type: 'json' };

const EXPECTED_PEERS = {
  '@astrojs/markdown-remark': '>=7.3.0 <8',
  '@astrojs/starlight': '>=0.42.0 <0.43.0',
  astro: '>=7.4.13 <8',
};

/**
 * Optional add-ons, exact-pinned. They are recorded under `dockitty.optionalPeers`,
 * not as optional peers: GitHub Packages drops `peerDependenciesMeta` from its
 * registry metadata, so npm and pnpm would install an optional peer for every site.
 */
const EXPECTED_OPTIONAL = {
  // Only sites that set `openapi` install it. Its `@astrojs/markdown-satteri`
  // peer is astro's own copy, not pinned (#531).
  'starlight-openapi': '0.27.0',
  // Only sites that render diagrams in build mode install it (#314).
  playwright: '1.62.1',
};

const NODE_FLOOR = '>=22.22.0';

describe('compatibility matrix', () => {
  it('pins the peer ranges adopters install against', () => {
    expect(toolkit.peerDependencies).toEqual(EXPECTED_PEERS);
  });

  it('declares no optional peer, and records the optional add-ons apart', () => {
    // The registry would turn an optional peer into a required one.
    expect(toolkit).not.toHaveProperty('peerDependenciesMeta');
    expect(toolkit.dockitty.optionalPeers).toEqual(EXPECTED_OPTIONAL);
    for (const name of Object.keys(EXPECTED_OPTIONAL)) {
      expect(toolkit.peerDependencies, name).not.toHaveProperty(name);
    }
  });

  it('keeps the playwright add-on on the exact @playwright/test the toolkit tests with (#314)', () => {
    // Build mode drives the consumer's playwright; the toolkit's own builds and
    // a11y run use @playwright/test. Bump both together, or a consumer pins a
    // version the toolkit never rendered with.
    expect(toolkit.dockitty.optionalPeers.playwright).toBe(root.devDependencies['@playwright/test']);
  });

  it('keeps Starlight on one 0.x minor, since Starlight minors break', () => {
    expect(toolkit.peerDependencies['@astrojs/starlight']).toMatch(/^>=0\.(\d+)\.\d+ <0\.(\d+)\.0$/);
    const [, from, to] = /^>=0\.(\d+)\.\d+ <0\.(\d+)\.0$/.exec(toolkit.peerDependencies['@astrojs/starlight'])!;
    expect(Number(to) - Number(from)).toBe(1);
  });

  it('declares the same Node floor for the toolkit and the workspace root', () => {
    expect(toolkit.engines.node).toBe(NODE_FLOOR);
    expect(root.engines.node).toBe(NODE_FLOOR);
  });
});
