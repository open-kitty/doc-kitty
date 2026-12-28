/**
 * `tableScrollRegion` — every Markdown table in a labelled scroll region, and
 * header labels on the cells of a stacked one (ADR-0098, #564).
 *
 * Starlight lets a wide table scroll by making the `<table>` itself
 * `display: block; overflow: auto`. A keyboard user cannot reach that scroll, and
 * a screen reader announces nothing about it. This pass wraps each table in
 *
 *     <div class="dk-table-scroll" role="region" tabindex="0" aria-label="…">
 *
 * so the region can take focus and scroll with the arrow keys, and is announced by
 * name. The name is the table's `<caption>`, else the nearest heading before it
 * (`Table: <heading>`, numbered when one heading has several tables), else the
 * page title (`Table: <title>`, numbered the same way), else `Table <n>`.
 *
 * A table the author marked to stack (`dk-table--stack`, `table-stack-marker.ts`)
 * also gets `data-label` on each body cell, from its column's header, which the
 * stacked layout shows next to the value. Because the stacked layout changes the
 * cells' `display`, which drops table semantics in some engines (WebKit), such a
 * table also carries the explicit ARIA table roles, so it stays a table with
 * column headers and cells to assistive technology. A marked table with no header
 * text cannot be labelled, so it is not stacked, and the build warns.
 *
 * A slide deck (`kind: Presentation`) is left alone: its slides lay out tables
 * themselves.
 */
import { isPresentationFile } from '../deck/is-presentation.js';
import { textOf } from '../glossary/link-node.js';
import { STACK_CLASS } from '../remark/table-stack-marker.js';

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

interface TableVFile {
  path?: string;
  history?: string[];
  data?: { astro?: { frontmatter?: Record<string, unknown> } };
}

export const SCROLL_CLASS = 'dk-table-scroll';

const isElement = (node: HastNode, tag?: string): boolean =>
  node.type === 'element' && (tag === undefined || node.tagName === tag);
const HEADING = /^h[2-6]$/;

function classes(node: HastNode): string[] {
  const value = node.properties?.className;
  return Array.isArray(value) ? value.map(String) : typeof value === 'string' ? value.split(/\s+/) : [];
}

const clean = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** The rows of a table section (`thead`/`tbody`/`tfoot`), or of the table itself. */
const rowsOf = (node: HastNode): HastNode[] => (node.children ?? []).filter((c) => isElement(c, 'tr'));
const cellsOf = (row: HastNode): HastNode[] => (row.children ?? []).filter((c) => isElement(c, 'td') || isElement(c, 'th'));

/**
 * Label the cells of a stacked table and give it explicit table roles. Returns
 * `false` when the table has no header text to label its cells with.
 */
export function labelStackedTable(table: HastNode): boolean {
  const sections = (table.children ?? []).filter((c) => isElement(c));
  const thead = sections.find((c) => c.tagName === 'thead');
  const headerRow = thead ? rowsOf(thead)[0] : undefined;
  const headers = headerRow ? cellsOf(headerRow).map((cell) => clean(textOf(cell as never))) : [];
  if (headers.every((h) => h === '')) return false;

  table.properties = { ...table.properties, role: 'table' };
  for (const section of sections) {
    if (!['thead', 'tbody', 'tfoot'].includes(section.tagName ?? '')) continue;
    section.properties = { ...section.properties, role: 'rowgroup' };
    for (const row of rowsOf(section)) {
      row.properties = { ...row.properties, role: 'row' };
      cellsOf(row).forEach((cell, index) => {
        const inHead = section.tagName === 'thead';
        const role = inHead ? 'columnheader' : cell.tagName === 'th' ? 'rowheader' : 'cell';
        const label = headers[index] ?? '';
        cell.properties = {
          ...cell.properties,
          role,
          ...(!inHead && label !== '' ? { dataLabel: label } : {}),
        };
      });
    }
  }
  return true;
}

/** Wrap every table under `tree`. Returns the warnings to log. */
export function wrapTables(tree: HastNode, pageTitle?: string): string[] {
  const warnings: string[] = [];
  // Before any heading, the page's own title (Starlight's h1) is the section.
  let lastHeading: string | undefined = pageTitle === undefined ? undefined : clean(pageTitle);
  const perHeading = new Map<string, number>();
  let count = 0;

  const labelFor = (table: HastNode): string => {
    count++;
    const caption = (table.children ?? []).find((c) => isElement(c, 'caption'));
    const captionText = caption ? clean(textOf(caption as never)) : '';
    if (captionText !== '') return captionText;
    if (lastHeading !== undefined && lastHeading !== '') {
      const n = (perHeading.get(lastHeading) ?? 0) + 1;
      perHeading.set(lastHeading, n);
      return n === 1 ? `Table: ${lastHeading}` : `Table ${n}: ${lastHeading}`;
    }
    return `Table ${count}`;
  };

  const visit = (parent: HastNode): void => {
    const children = parent.children;
    if (!children) return;
    for (let i = 0; i < children.length; i++) {
      const node = children[i];
      if (isElement(node) && HEADING.test(node.tagName ?? '')) {
        lastHeading = clean(textOf(node as never));
        continue;
      }
      if (isElement(node, 'table')) {
        const alreadyWrapped = isElement(parent, 'div') && classes(parent).includes(SCROLL_CLASS);
        if (classes(node).includes(STACK_CLASS) && !labelStackedTable(node)) {
          node.properties = { ...node.properties, className: classes(node).filter((c) => c !== STACK_CLASS) };
          warnings.push('a table marked "dk-table: stack" has no header text to label its cells, so it is not stacked');
        }
        if (!alreadyWrapped) {
          children[i] = {
            type: 'element',
            tagName: 'div',
            properties: { className: [SCROLL_CLASS], role: 'region', tabIndex: 0, ariaLabel: labelFor(node) },
            children: [node],
          };
        } else {
          labelFor(node);
        }
        continue;
      }
      visit(node);
    }
  };
  visit(tree);
  return warnings;
}

/** The rehype plugin. */
export default function tableScrollRegion() {
  return (tree: HastNode, file: TableVFile) => {
    if (isPresentationFile(file as never)) return;
    const where = file.path ?? file.history?.[0] ?? 'a page';
    const title = file.data?.astro?.frontmatter?.title;
    for (const warning of wrapTables(tree, typeof title === 'string' ? title : undefined)) console.warn(`[dk:table] ${where}: ${warning}`);
  };
}
