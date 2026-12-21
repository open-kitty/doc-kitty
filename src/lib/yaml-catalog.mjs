// @ts-check
/**
 * The one reader of a YAML catalog file in `_meta/` (the bibliography, tools
 * and measures catalogs). Bare-Node safe (no Astro), so the build-free
 * `validate-catalog.mjs` gate and the build share it.
 *
 * A catalog is ONE YAML document holding a list of records. It is parsed with
 * the `yaml` package (YAML 1.2 core schema, merge keys on), the parser Astro's
 * `file()` loader uses for the bibliography and tools collections, so the gate
 * reads a catalog as the build does:
 *
 *  - a leading `---` document marker, a closing `...` and CRLF line ends all
 *    parse;
 *  - with `{ asAstroFile: true }` (the bibliography and tools catalogs, which
 *    the build reads with Astro's `file()` loader) the text is parsed exactly as
 *    that loader parses it: `customTags: ['timestamp']`, `schema: 'core'`, and
 *    no byte order mark stripped. A BOM in front of a plain list then fails to
 *    parse, as it does in the build, and a date-like scalar reads as a `Date`.
 *    Without the option (the measures catalog, which only this module reads) a
 *    leading byte order mark is dropped;
 *  - a second document (a frontmatter-style file closed with `---`) is an
 *    error, named in author language with the line where it starts, never
 *    silently dropped records;
 *  - an empty, `---`-only or comment-only file is `empty`, so a caller can say
 *    what an empty catalog means for it.
 *
 * @module yaml-catalog
 */

import { readFileSync } from 'node:fs';
import { parseDocument } from 'yaml';

/**
 * @typedef {object} YamlCatalogRead
 * @property {unknown} data the parsed value; `undefined` when `empty` or on a problem
 * @property {boolean} empty the file holds no YAML value (empty, `---` only, or comments only)
 * @property {string | null} problem why the file cannot be read, or null
 * @property {boolean} [markerOnly] `empty` because the file holds only a bare `---` (a null document)
 */

/**
 * Parse the text of a catalog file.
 *
 * @param {string} text
 * @param {{ asAstroFile?: boolean }} [options] parse exactly as Astro's `file()` loader does
 * @returns {YamlCatalogRead} `problem` has no file name or tag: the caller adds them
 */
export function parseYamlCatalog(text, { asAstroFile = false } = {}) {
  const doc = asAstroFile
    ? parseDocument(text, { customTags: ['timestamp'], merge: true, schema: 'core' })
    : parseDocument(text.replace(/^\uFEFF/, ''), { merge: true });
  const [error] = doc.errors;
  if (error) {
    const line = error.linePos?.[0]?.line;
    if (error.code === 'MULTIPLE_DOCS') {
      const at = line === undefined ? '' : ` at line ${line}`;
      return {
        data: undefined,
        empty: false,
        problem:
          `holds more than one YAML document (a second one starts${at}). ` +
          `A catalog is one YAML list: remove the \`---\`${at}, or end the list with \`...\` instead.`,
      };
    }
    return { data: undefined, empty: false, problem: `cannot be parsed (${error.message.split('\n')[0]})` };
  }
  // No node at all (empty or comment-only), or a null scalar (a bare `---`).
  const data = doc.contents === null ? null : doc.toJS();
  if (data === null || data === undefined) {
    return { data: undefined, empty: true, problem: null, markerOnly: doc.contents !== null };
  }
  return { data, empty: false, problem: null };
}

/**
 * Read and parse a catalog file. Never throws: an unreadable file is a problem.
 *
 * @param {string} file
 * @param {{ asAstroFile?: boolean }} [options] see {@link parseYamlCatalog}
 * @returns {YamlCatalogRead}
 */
export function readYamlCatalog(file, options) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (err) {
    return { data: undefined, empty: false, problem: `cannot be read (${err instanceof Error ? err.message : String(err)})` };
  }
  return parseYamlCatalog(text, options);
}
