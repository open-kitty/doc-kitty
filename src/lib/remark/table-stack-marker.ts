/**
 * `tableStackMarker` — the opt-in for stacked rows on a narrow column (ADR-0098,
 * #564). An author marks one descriptive table by putting a comment on the line
 * before it:
 *
 *     <!-- dk-table: stack -->
 *     | Field | Meaning |
 *     | ----- | ------- |
 *
 * In MDX, where HTML comments are not allowed, the same words go in an
 * expression comment: `{/* dk-table: stack *\/}`. The comment is invisible on
 * GitHub and in every other Markdown renderer, so the source stays a plain table.
 *
 * The marker gives the table the class `dk-table--stack` (through
 * `data.hProperties`, which `mdast-util-to-hast` copies onto the `<table>`) and is
 * removed. The rehype pass (`table-scroll-region.ts`) then labels the cells. A
 * marker that is not followed by a table is left in place, and the build warns.
 * Unmarked tables, comparison matrices included, are never stacked.
 */

interface MdastNode {
  type: string;
  value?: string;
  children?: MdastNode[];
  data?: { hProperties?: Record<string, unknown> } & Record<string, unknown>;
  position?: { start?: { line?: number } };
}

/** The class an opted-in table carries. */
export const STACK_CLASS = 'dk-table--stack';

const HTML_MARKER = /^<!--\s*dk-table\s*:\s*stack\s*-->$/i;
const MDX_MARKER = /^\/\*\s*dk-table\s*:\s*stack\s*\*\/$/i;

/** True when `node` is the stack marker, in Markdown or MDX form. */
export function isStackMarker(node: MdastNode): boolean {
  const value = (node.value ?? '').trim();
  if (node.type === 'html') return HTML_MARKER.test(value);
  if (node.type === 'mdxFlowExpression') return MDX_MARKER.test(value);
  return false;
}

function addClass(table: MdastNode): void {
  table.data ??= {};
  const props = (table.data.hProperties ??= {});
  const existing = props.className;
  const list = Array.isArray(existing) ? existing.map(String) : typeof existing === 'string' ? existing.split(/\s+/) : [];
  if (!list.includes(STACK_CLASS)) list.push(STACK_CLASS);
  props.className = list;
}

/** Apply the markers in `tree`. Returns the line numbers of markers that mark nothing. */
export function applyStackMarkers(tree: MdastNode): number[] {
  const stray: number[] = [];
  const visit = (parent: MdastNode): void => {
    const children = parent.children;
    if (!children) return;
    for (let i = 0; i < children.length; i++) {
      const node = children[i];
      if (isStackMarker(node)) {
        const next = children[i + 1];
        if (next?.type === 'table') {
          addClass(next);
          children.splice(i, 1);
          i--;
        } else {
          stray.push(node.position?.start?.line ?? 0);
        }
        continue;
      }
      visit(node);
    }
  };
  visit(tree);
  return stray;
}

/** The remark plugin. */
export default function tableStackMarker() {
  return (tree: MdastNode, file: { path?: string; history?: string[] }) => {
    const stray = applyStackMarkers(tree);
    const where = file.path ?? file.history?.[0] ?? 'a page';
    for (const line of stray) {
      console.warn(`[dk:table] ${where}:${line}: a "dk-table: stack" marker must be directly followed by a table, so it does nothing`);
    }
  };
}
