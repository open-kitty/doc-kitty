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
 *  - a leading `---` document marker, a closing `...`, a byte order mark and
 *    CRLF line ends all parse;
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
 */

/**
 * Parse the text of a catalog file.
 *
 * @param {string} text
 * @returns {YamlCatalogRead} `problem` has no file name or tag: the caller adds them
 */
export function parseYamlCatalog(text) {
  const doc = parseDocument(text.replace(/^\uFEFF/, ''), { merge: true });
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
  if (data === null || data === undefined) return { data: undefined, empty: true, problem: null };
  return { data, empty: false, problem: null };
}

/**
 * Read and parse a catalog file. Never throws: an unreadable file is a problem.
 *
 * @param {string} file
 * @returns {YamlCatalogRead}
 */
export function readYamlCatalog(file) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (err) {
    return { data: undefined, empty: false, problem: `cannot be read (${err instanceof Error ? err.message : String(err)})` };
  }
  return parseYamlCatalog(text);
}
