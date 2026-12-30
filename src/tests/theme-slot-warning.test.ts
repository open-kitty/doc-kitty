/** #597: a theme that fills a slot nothing renders gets a build warning that names it. */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { defineDocKittyIntegrations } from '../lib/config.js';
import { DK_SLOT_NAMES, RENDERED_SLOT_NAMES, type DocKittyTheme } from '../lib/theme.js';
import { restoreInternalEnv } from './helpers/restore-internal-env';

restoreInternalEnv();
afterEach(() => vi.restoreAllMocks());

const COMPONENTS = path.resolve(import.meta.dirname, '..', 'components');

function slotWarnings(theme: DocKittyTheme): string[] {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  defineDocKittyIntegrations({ title: 'Docs', theme });
  return warn.mock.calls.map(([message]) => String(message)).filter((message) => message.includes('the theme fills'));
}

const fill = (names: readonly string[]) => Object.fromEntries(names.map((name) => [name, './Mine.astro'])) as DocKittyTheme['slots'];

describe('a theme slot that nothing renders', () => {
  it.each(DK_SLOT_NAMES.filter((name) => !RENDERED_SLOT_NAMES.includes(name)))('warns once and names %s', (name) => {
    const warnings = slotWarnings({ slots: fill([name]) });
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain(`the theme fills ${name}, but nothing renders`);
  });

  it('warns for a slot filled by an extended theme', () => {
    expect(slotWarnings({ extends: { slots: fill(['dk:toc']) } })).toHaveLength(1);
  });

  it('stays quiet for the rendered slots, and without slots', () => {
    expect(slotWarnings({ slots: fill(RENDERED_SLOT_NAMES) })).toEqual([]);
    expect(slotWarnings({})).toEqual([]);
  });

  it('says how to restyle a block DocKitty draws itself', () => {
    expect(slotWarnings({ slots: fill(['dk:related']) })[0]).toContain('DocKitty draws dk:related itself');
    expect(slotWarnings({ slots: fill(['dk:toc']) })[0]).not.toContain('itself');
  });

  it('lists exactly the slots the carriers read', () => {
    const read = new Set<string>();
    for (const file of readdirSync(COMPONENTS, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.astro'))) {
      const source = readFileSync(path.join(COMPONENTS, file), 'utf8');
      const lookups = [...source.matchAll(/slotComponents\[([^\]]*)\]/g)].map(([, key]) => key);
      for (const key of lookups) {
        const name = /^'(dk:[a-z-]+)'$/.exec(key)?.[1];
        expect(name, `${file} reads slotComponents[${key}]: use a literal name, so this test can see it`).toBeDefined();
        read.add(name!);
      }
    }
    expect([...read].sort()).toEqual([...RENDERED_SLOT_NAMES].sort());
  });
});
