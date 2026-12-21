/**
 * #408: one version for both published packages. The release workflow's
 * verify job fails a tag whose `mcp/package.json` version differs from
 * `src/package.json`, but only after the tag is pushed; this test fails the
 * release PR itself, before anything is tagged.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (rel: string) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8')) as { name: string; version: string };

describe('the toolkit and the MCP server carry one version (#408)', () => {
  it('mcp/package.json has the version of src/package.json', () => {
    const toolkit = read('../package.json');
    const mcp = read('../../mcp/package.json');
    expect(toolkit.name).toBe('@open-kitty/doc-toolkit');
    expect(mcp.name).toBe('@open-kitty/doc-kitty-mcp');
    expect(mcp.version).toBe(toolkit.version);
  });
});
