/**
 * Tables (ADR-0098, #564) without a build: the stack marker (mdast), then the
 * scroll region and the stacked cells' labels (hast), through the same
 * remark-gfm → mdast-util-to-hast path Astro uses.
 */
import { toHast } from 'mdast-util-to-hast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';
import { wrapTables, SCROLL_CLASS } from '../lib/rehype/table-scroll-region.js';
import { applyStackMarkers, isStackMarker, STACK_CLASS } from '../lib/remark/table-stack-marker.js';

type Node = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] };

function render(markdown: string): { tree: Node; stray: number[]; warnings: string[] } {
  const mdast = unified().use(remarkParse).use(remarkGfm).parse(markdown);
  const transformed = unified().use(remarkGfm).runSync(mdast) as never;
  const stray = applyStackMarkers(transformed);
  const tree = toHast(transformed, { allowDangerousHtml: true }) as unknown as Node;
  const warnings = wrapTables(tree);
  return { tree, stray, warnings };
}
const all = (node: Node, tag: string): Node[] =>
  [...(node.tagName === tag ? [node] : []), ...(node.children ?? []).flatMap((c) => all(c, tag))];
const ofType = (node: Node, type: string): Node[] =>
  [...(node.type === type ? [node] : []), ...(node.children ?? []).flatMap((c) => ofType(c, type))];
const regions = (tree: Node) => all(tree, 'div').filter((d) => (d.properties?.className as string[] | undefined)?.includes(SCROLL_CLASS));

const TABLE = '| Field | Meaning |\n| --- | --- |\n| `title` | The page title |\n| `kind` | How to read it |\n';

describe('the scroll region', () => {
  it('wraps every table, named after the heading before it', () => {
    const { tree } = render(`## Fields\n\n${TABLE}\n${TABLE}\n## Other\n\n${TABLE}`);
    const found = regions(tree);
    expect(found).toHaveLength(3);
    for (const region of found) {
      expect(region.properties).toMatchObject({ role: 'region', tabIndex: 0 });
      expect(region.children?.[0]?.tagName).toBe('table');
    }
    expect(found.map((r) => r.properties?.ariaLabel)).toEqual(['Table: Fields', 'Table 2: Fields', 'Table: Other']);
  });
  it('numbers tables with no heading before them, in page order', () => {
    const { tree } = render(`${TABLE}\n${TABLE}`);
    expect(regions(tree).map((r) => r.properties?.ariaLabel)).toEqual(['Table 1', 'Table 2']);
  });
  it('names a table before the first heading after the page title', () => {
    const mdast = unified().use(remarkParse).use(remarkGfm).parse(`${TABLE}\n${TABLE}`);
    const tree = toHast(unified().use(remarkGfm).runSync(mdast) as never) as unknown as Node;
    wrapTables(tree, 'Translating the pagination');
    expect(regions(tree).map((r) => r.properties?.ariaLabel)).toEqual(['Table: Translating the pagination', 'Table 2: Translating the pagination']);
  });
  it('takes a caption first, and does not wrap twice', () => {
    const tree: Node = {
      type: 'root',
      children: [{ type: 'element', tagName: 'table', properties: {}, children: [{ type: 'element', tagName: 'caption', children: [{ type: 'text', value: 'Release dates' }] }] }],
    };
    wrapTables(tree);
    wrapTables(tree);
    expect(regions(tree)).toHaveLength(1);
    expect(regions(tree)[0]?.properties?.ariaLabel).toBe('Release dates');
  });
  it('leaves an unmarked table unstacked, without labels or roles', () => {
    const { tree } = render(TABLE);
    const table = all(tree, 'table')[0]!;
    expect(table.properties?.className ?? []).not.toContain(STACK_CLASS);
    expect(table.properties?.role).toBeUndefined();
    expect(all(tree, 'td').every((td) => td.properties?.dataLabel === undefined)).toBe(true);
  });
});

describe('stacked tables', () => {
  it('a marker stacks the table after it, which then carries labels and table roles', () => {
    const { tree, stray } = render(`<!-- dk-table: stack -->\n${TABLE}`);
    expect(stray).toEqual([]);
    // The marker is gone: no raw HTML node is left anywhere in the tree.
    expect(ofType(tree, 'raw').concat(ofType(tree, 'comment'))).toEqual([]);
    const table = all(tree, 'table')[0]!;
    expect(table.properties?.className).toContain(STACK_CLASS);
    expect(table.properties?.role).toBe('table');
    expect(all(tree, 'thead')[0]?.properties?.role).toBe('rowgroup');
    expect(all(tree, 'th').map((th) => th.properties?.role)).toEqual(['columnheader', 'columnheader']);
    expect(all(tree, 'td').map((td) => [td.properties?.role, td.properties?.dataLabel])).toEqual([
      ['cell', 'Field'],
      ['cell', 'Meaning'],
      ['cell', 'Field'],
      ['cell', 'Meaning'],
    ]);
  });
  it('marks only the next table', () => {
    const { tree } = render(`<!-- dk-table: stack -->\n${TABLE}\n${TABLE}`);
    expect(all(tree, 'table').map((t) => (t.properties?.className as string[] | undefined)?.includes(STACK_CLASS) ?? false)).toEqual([true, false]);
  });
  it('a marker with no table after it does nothing, and is reported', () => {
    const { tree, stray } = render('Intro.\n\n<!-- dk-table: stack -->\n\nA paragraph.\n');
    expect(stray).toEqual([3]);
    expect(all(tree, 'table')).toEqual([]);
  });
  it('a marked table with no header text is not stacked, with a warning', () => {
    const { tree, warnings } = render('<!-- dk-table: stack -->\n|  |  |\n| --- | --- |\n| a | b |\n');
    expect(all(tree, 'table')[0]?.properties?.className ?? []).not.toContain(STACK_CLASS);
    expect(warnings).toHaveLength(1);
  });
  it.each([
    ['html', '<!-- dk-table: stack -->', true],
    ['html', '<!--dk-table:stack-->', true],
    ['html', '<!-- dk-table: scroll -->', false],
    ['mdxFlowExpression', '/* dk-table: stack */', true],
    ['paragraph', '<!-- dk-table: stack -->', false],
  ])('%s %j is a marker: %s', (type, value, expected) => {
    expect(isStackMarker({ type, value })).toBe(expected);
  });
});

describe('the stacked-table sheet', () => {
  it('writes the default breakpoint, or a theme token that is a length, into the container query', async () => {
    const { emitTableStackSheet, resolveTheme } = await import('../lib/theme.js');
    expect(emitTableStackSheet(resolveTheme(undefined))).toContain('@container dk-table (width < 40rem)');
    const themed = resolveTheme({ tokens: { '--dk-table-stack-below': '30rem' } });
    expect(emitTableStackSheet(themed)).toContain('@container dk-table (width < 30rem)');
  });
  it('falls back, with a warning, when the token is not a plain length', async () => {
    const { emitTableStackSheet, resolveTheme } = await import('../lib/theme.js');
    const log: string[] = [];
    const sheet = emitTableStackSheet(resolveTheme({ tokens: { '--dk-table-stack-below': 'var(--x)' } }), (m) => log.push(m));
    expect(sheet).toContain('(width < 40rem)');
    expect(log).toHaveLength(1);
  });
  it('takes the label colour and weight from theme tokens, defaulting to the strong text', async () => {
    const { emitTableStackSheet, resolveTheme } = await import('../lib/theme.js');
    const sheet = emitTableStackSheet(resolveTheme(undefined));
    expect(sheet).toContain('color: var(--dk-table-stack-label-color, var(--sl-color-white, var(--dk-color-text-strong)));');
    expect(sheet).toContain('font-weight: var(--dk-table-stack-label-weight, var(--dk-weight-semibold));');
  });
  it('labels without a second reading: the generated label has empty alternative text', async () => {
    const { emitTableStackSheet, resolveTheme } = await import('../lib/theme.js');
    expect(emitTableStackSheet(resolveTheme(undefined))).toContain('content: attr(data-label) / "";');
  });
});

describe('where the stacked-table breakpoint comes from', () => {
  it('a brand layer merged through extends feeds it, as a consumer layer does', async () => {
    const { emitTableStackSheet, resolveTheme } = await import('../lib/theme.js');
    const brand = { name: 'brand', tokens: { '--dk-table-stack-below': '30rem' }, customCss: ['/brand/brand.css'] };
    expect(emitTableStackSheet(resolveTheme({ extends: brand }))).toContain('(width < 30rem)');
    expect(emitTableStackSheet(resolveTheme({ extends: brand, tokens: { '--dk-table-stack-below': '25rem' } }))).toContain('(width < 25rem)');
  });
  it('warns when a stylesheet tries to set it, and not when the tokens object does', async () => {
    const { mkdtempSync, writeFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const { warnStackBreakpointInCss } = await import('../lib/manifest.js');
    const { resolveTheme } = await import('../lib/theme.js');
    const dir = mkdtempSync(join(tmpdir(), 'dk-stack-'));
    const sheet = join(dir, 'brand.css');
    writeFileSync(sheet, ':root { --dk-table-stack-below: 30rem; }');
    const log: string[] = [];
    warnStackBreakpointInCss(resolveTheme({ customCss: [sheet] }), (m) => log.push(m));
    expect(log).toHaveLength(1);
    expect(log[0]).toContain('cannot move');
    const quiet: string[] = [];
    warnStackBreakpointInCss(resolveTheme({ customCss: [sheet], tokens: { '--dk-table-stack-below': '30rem' } }), (m) => quiet.push(m));
    expect(quiet).toEqual([]);
  });
});
