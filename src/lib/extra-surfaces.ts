/**
 * A site's own machine routes (`extraSurfaces`, #595): listed next to the toolkit's in
 * `/api/index.json`, `/llms.txt` and the footer, each only when its route exists.
 */
import { SURFACE_ROUTES } from './served-surfaces.js';

export interface ExtraSurface {
  /** A stable name for clients, such as `products`. */
  id: string;
  /** The route's address, without the site's base, such as `/api/products.json`. */
  path: string;
  /** The link text. */
  label: string;
  /** The media type the route answers with, such as `application/json`. */
  mediaType: string;
}

const KEYS = ['id', 'path', 'label', 'mediaType'] as const;

/** Names the index already gives a meaning, beside the route-detected surfaces. */
const CORE_IDS = new Set([...Object.keys(SURFACE_ROUTES), 'sitemap', 'okf', 'openapi', 'pdf', 'self', 'mcp', 'extra']);
const CORE_PATHS = new Set<string>([...Object.values(SURFACE_ROUTES), '/sitemap-index.xml']);
/** Folders the toolkit writes whole: a site's route there could replace one of its files. */
const CORE_FOLDERS = ['/api/pages/', '/okf/', '/pdf/', '/print/'];

/** Validate the `extraSurfaces` option; `[]` when it is absent. */
export function resolveExtraSurfaces(input: unknown): ExtraSurface[] {
  if (input === undefined) return [];
  if (!Array.isArray(input)) throw new Error('[dk-config] extraSurfaces must be an array of { id, path, label, mediaType }.');
  const ids = new Set<string>();
  const paths = new Set<string>();
  return input.map((entry: unknown, i) => {
    const at = `extraSurfaces[${i}]`;
    const fail = (message: string): never => {
      throw new Error(`[dk-config] ${at}${message}`);
    };
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return fail(' must be an object { id, path, label, mediaType }.');
    const record = entry as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (!(KEYS as readonly string[]).includes(key)) fail(` has an unknown key "${key}"; the keys are ${KEYS.join(', ')}.`);
    }
    // One line each: a line break in a label could forge an entry in llms.txt.
    const text = (key: (typeof KEYS)[number]): string => {
      const value = record[key];
      if (typeof value !== 'string' || value.trim() === '' || /[\r\n\u2028\u2029]/.test(value)) return fail(`.${key} must be a non-empty text on one line.`);
      return value.trim();
    };
    const [id, path, label, mediaType] = KEYS.map(text);

    if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(id)) fail(`.id "${id}" must start with a letter and hold only letters, digits and hyphens.`);
    if (/[[\]]/.test(path)) fail(`.path "${path}" has a parameter. A link needs one real address, such as /api/products.json.`);
    if (!/^(?:\/(?!\.{1,2}(?:\/|$))[A-Za-z0-9._~-]+)+$/.test(path)) {
      fail(`.path "${path}" must be a plain address that starts with "/", without the site's base, a trailing "/", a query or a "#", such as /api/products.json.`);
    }
    if (!/^[\w.+-]+\/[\w.+-]+(?:\s*;.*)?$/.test(mediaType)) fail(`.mediaType "${mediaType}" is not a media type, such as application/json.`);

    if (CORE_IDS.has(id)) fail(`.id "${id}" is the name of a DocKitty surface. Choose another.`);
    if (CORE_PATHS.has(path) || CORE_FOLDERS.some((folder) => path.startsWith(folder))) {
      fail(`.path "${path}" belongs to a DocKitty surface. Choose another.`);
    }
    if (ids.has(id)) fail(`.id "${id}" is used twice.`);
    if (paths.has(path)) fail(`.path "${path}" is listed twice.`);
    ids.add(id);
    paths.add(path);
    return { id, path, label, mediaType };
  });
}
