/**
 * Which art a page's title backdrop shows (ADR-0097, #562). Pure: the PageTitle
 * carrier passes the docs image table and the default, and gets the image to show
 * or `undefined` for a plain title.
 *
 *  - absent: plain, silently;
 *  - `true`: the site or theme default (`assets.titleBackdrop`), or plain with a
 *    warning when none is configured;
 *  - `{src, alt?, position?}`: the page's own art, resolved below `docsDir` like
 *    `hero_image` (#561), or plain with a warning when it is not there. A remote
 *    or site-absolute `src` is not supported: the art must go through the image
 *    pipeline, so that warns too.
 *
 * `position` becomes an inline `object-position`, so only what such a value is
 * made of is let through: one to four of the keywords `left`, `right`, `top`,
 * `bottom` and `center`, lengths and percentages. Anything else (`calc()`, a
 * misspelt keyword) is dropped with a warning rather than written into the page.
 */
import { lookupDocImage } from '../components/slots/image-paths.js';

export type TitleBackdropField = true | { src: string; alt?: string; position?: string } | undefined;

export interface ResolvedTitleBackdrop<T> {
  image: T;
  source: 'page' | 'default';
  alt?: string;
  position?: string;
}

const KEYWORD = /^(left|right|top|bottom|center)$/i;
const LENGTH = /^[-+]?(\d+\.?\d*|\.\d+)(%|px|r?em|ch|ex|vh|vw|vmin|vmax|vi|vb|cm|mm|in|pt|pc)$|^[-+]?0$/i;

/** `value` when it is a plain `object-position`, else `undefined`. */
export function safeObjectPosition(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0 || parts.length > 4) return undefined;
  return parts.every((part) => KEYWORD.test(part) || LENGTH.test(part)) ? parts.join(' ') : undefined;
}

const warned = new Set<string>();

export function resolveTitleBackdrop<T>(
  field: TitleBackdropField,
  context: {
    filePath: string | undefined;
    docsDir: string;
    table: Readonly<Record<string, T>>;
    fallback: T | undefined;
    warn?: (message: string) => void;
  },
): ResolvedTitleBackdrop<T> | undefined {
  if (field === undefined) return undefined;
  const page = context.filePath ?? 'a page';
  const warn = (message: string): void => {
    const line = `[dk:title-backdrop] ${page}: ${message}`;
    if (warned.has(line)) return;
    warned.add(line);
    (context.warn ?? console.warn)(line);
  };
  if (field === true) {
    if (context.fallback !== undefined) return { image: context.fallback, source: 'default' };
    warn('title_backdrop is true, but the site and theme set no assets.titleBackdrop, so the title is plain');
    return undefined;
  }
  const found = lookupDocImage(field.src, context.filePath, context.docsDir, context.table);
  if ('verbatim' in found) {
    warn(`title_backdrop.src ${field.src} is not a page-relative image, so the title is plain`);
    return undefined;
  }
  if ('missing' in found) {
    warn(`title_backdrop.src ${found.missing} was not found, so the title is plain`);
    return undefined;
  }
  const position = safeObjectPosition(field.position);
  if (field.position !== undefined && position === undefined) {
    warn(`title_backdrop.position "${field.position}" is not an object-position value, so it is ignored`);
  }
  return {
    image: found.image,
    source: 'page',
    ...(field.alt !== undefined && field.alt.trim() !== '' ? { alt: field.alt } : {}),
    ...(position !== undefined ? { position } : {}),
  };
}
