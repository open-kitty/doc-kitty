/**
 * #265 — the llms.txt `preamble`: free text a site writes between the `>`
 * summary and the rest of the index (llmstxt.org allows it there). Inline
 * Markdown or a file read relative to the site root. Without the option the
 * output is unchanged.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { LlmsTxtRouteOptions } from '../lib/routes/llms-txt.js';

const { entries } = vi.hoisted(() => ({
  entries: [] as Array<{ id: string; data: Record<string, unknown> }>,
}));

vi.mock('astro:content', () => ({
  getCollection: async () => entries,
}));

const { llmsTxtRoute } = await import('../lib/routes/llms-txt.js');

const SITE = new URL('https://docs.example/');
const dirs: string[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  entries.length = 0;
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

async function render(options: Partial<LlmsTxtRouteOptions> = {}): Promise<string> {
  entries.push({ id: 'guides/a', data: { title: 'A', doc_status: 'active' } });
  const route = llmsTxtRoute({ title: 'Docs', description: 'The docs.', ...options });
  const res = await (route as (ctx: { site: URL }) => Promise<Response>)({ site: SITE });
  return res.text();
}

describe('llms.txt preamble (#265)', () => {
  it('writes an inline preamble right after the summary', async () => {
    const txt = await render({ preamble: 'These docs cover 3.x.\n\n- Old pages: /1.x/\n' });
    expect(txt.startsWith('# Docs\n\n> The docs.\n\nThese docs cover 3.x.\n\n- Old pages: /1.x/\n\nFull machine index:')).toBe(true);
  });

  it('reads a preamble file relative to the site root', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'dk-llms-preamble-'));
    dirs.push(root);
    writeFileSync(path.join(root, 'llms-preamble.md'), 'Read me first.\n');
    vi.spyOn(process, 'cwd').mockReturnValue(root);
    const txt = await render({ preamble: { file: 'llms-preamble.md' } });
    expect(txt).toContain('> The docs.\n\nRead me first.\n\nFull machine index:');
  });

  it('places the preamble after the title when there is no summary', async () => {
    const txt = await render({ description: undefined, preamble: 'Stance.' });
    expect(txt.startsWith('# Docs\n\nStance.\n\nFull machine index:')).toBe(true);
  });

  it('fails the build when the preamble file is missing', async () => {
    await expect(render({ preamble: { file: 'no-such-preamble.md' } })).rejects.toThrow(/llms\.txt preamble/);
  });

  it('is byte-identical without the option, and with a blank one', async () => {
    const without = await render();
    entries.length = 0;
    expect(await render({ preamble: '  \n' })).toBe(without);
  });
});
