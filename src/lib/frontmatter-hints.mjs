// @ts-check
/**
 * Frontmatter messages that name the fix (#480). Bare-Node safe and fs-free, so
 * the `validate-frontmatter` gate and the build's docs loader give the same
 * advice in the same words.
 *
 *  - {@link quotingHint}: a page whose frontmatter does not parse, where a plain
 *    `key: value` line holds a value YAML reads as structure (a `: ` inside it,
 *    or a leading indicator such as `&`, `*`, `!`, `%`, `@` or a backtick).
 *    The hint names the key and shows the quoted form.
 *  - {@link commentedValueHint}: a value that starts with ` #`, which YAML
 *    reads as a comment, so the key is silently empty.
 *  - {@link descriptionLengthMessage}: the length and the limit, in one sentence.
 *
 * @module frontmatter-hints
 */

/**
 * @typedef {object} UnquotedValue
 * @property {string} key
 * @property {number} line 1-based line in the page file
 * @property {string} value the value as written
 * @property {string} quoted the line with the value quoted
 */

/** A top-level `key: value` line. */
const KEY_LINE = /^([A-Za-z_][\w.-]*):[ \t]+(\S.*?)[ \t]*$/;

/** A block scalar header (`|`, `>-`, `|2+` …, maybe with a comment): legitimate YAML. */
const BLOCK_HEADER = /^[|>](?:[1-9][-+]?|[-+][1-9]?)?(?:[ \t]+#.*)?$/;

/** The page's frontmatter lines, numbered from the file's first line; null without a block. */
function frontmatterLines(/** @type {string} */ raw) {
  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/);
  if (lines[0]?.trim() !== '---') return null;
  const end = lines.findIndex((l, i) => i > 0 && /^(---|\.\.\.)\s*$/.test(l));
  return (end === -1 ? lines.slice(1) : lines.slice(1, end)).map((text, i) => ({ text, line: i + 2 }));
}

/**
 * Double-quote a value for YAML. JSON's string syntax is valid YAML
 * double-quoted syntax, so this escapes `"` and `\` the same way.
 *
 * @param {string} value
 */
const quote = (value) => JSON.stringify(value);

/**
 * Every plain `key: value` line whose value YAML would not read as plain text.
 *
 * @param {string} raw the whole page file
 * @returns {UnquotedValue[]}
 */
export function unquotedValues(raw) {
  const lines = frontmatterLines(raw);
  if (!lines) return [];
  /** @type {UnquotedValue[]} */
  const out = [];
  for (const { text, line } of lines) {
    const match = KEY_LINE.exec(text);
    if (!match) continue;
    const key = match[1] ?? '';
    const value = match[2] ?? '';
    // Quoted, flow and block values are written on purpose.
    if (/^["'[{]/.test(value) || BLOCK_HEADER.test(value)) continue;
    const structural = /:(\s|$)/.test(value) || /^[&*!%@`|>]/.test(value) || /\s#/.test(value);
    if (structural) out.push({ key, line, value, quoted: `${key}: ${quote(value)}` });
  }
  return out;
}

/**
 * The hint for a page whose frontmatter does not parse, or null when no line
 * looks like the cause. When the parser gave a line, the nearest suspect line at
 * or before it is named; otherwise the first.
 *
 * @param {string} raw the whole page file
 * @param {number} [errorLine] 1-based line in the page file where the parser stopped
 * @returns {string | null}
 */
export function quotingHint(raw, errorLine) {
  const suspects = unquotedValues(raw).filter((s) => !s.value.startsWith('#'));
  if (suspects.length === 0) return null;
  const before = errorLine === undefined ? [] : suspects.filter((s) => s.line <= errorLine);
  const s = before.length ? /** @type {UnquotedValue} */ (before.at(-1)) : /** @type {UnquotedValue} */ (suspects[0]);
  return `hint: the value of \`${s.key}\` (line ${s.line}) needs quotes, because YAML reads ${describe(s.value)} as structure. Write it as: ${s.quoted}`;
}

/** What makes the value structural, in words. */
function describe(/** @type {string} */ value) {
  if (/:(\s|$)/.test(value)) return 'a ": " inside a value';
  return `a value that starts with "${value[0]}"`;
}

/**
 * A warning for each key whose value is empty because it starts with `#`
 * (a YAML comment). Only keys whose parsed value is null are named.
 *
 * @param {string} raw the whole page file
 * @param {Record<string, unknown>} data the parsed frontmatter
 * @returns {string[]}
 */
export function commentedValueHints(raw, data) {
  const lines = frontmatterLines(raw);
  if (!lines) return [];
  /** @type {string[]} */
  const out = [];
  for (const { text, line } of lines) {
    const match = /^([A-Za-z_][\w.-]*):[ \t]+(#.*?)[ \t]*$/.exec(text);
    if (!match) continue;
    const key = match[1] ?? '';
    const value = match[2] ?? '';
    if (data[key] !== null && data[key] !== undefined) continue;
    out.push(commentedValueHint(key, line, value));
  }
  return out;
}

/**
 * @param {string} key
 * @param {number} line
 * @param {string} value
 */
export function commentedValueHint(key, line, value) {
  return `\`${key}\` (line ${line}) is empty: YAML reads a value that starts with "#" as a comment. Write it as: ${key}: ${quote(value)}`;
}

/**
 * The description-length message: the length and the limit. Both the gate and
 * the build print it after the field name (`` `description`: ``).
 *
 * @param {number} length
 * @param {number} max
 */
export function descriptionLengthMessage(length, max) {
  return `${length} characters; the limit is ${max}`;
}

/**
 * Add the quoting hint to a frontmatter parse error the build's content loader
 * raised, so `astro dev` and `astro build` say what the gate says. Astro reports
 * such an error as a `MarkdownError` (or the YAML library's `YAMLParseError`);
 * any other error, or one with no suspect line, is returned unchanged.
 *
 * @param {unknown} err
 * @param {string} raw the page file
 * @returns {unknown} the same error
 */
export function withQuotingHint(err, raw) {
  if (!(err instanceof Error) || !['MarkdownError', 'YAMLParseError'].includes(err.name)) return err;
  const e = /** @type {Error & { loc?: { line?: number }, linePos?: { line: number }[], hint?: string }} */ (err);
  // Astro's location is 0-based in the file; the YAML library's is 1-based from the `---` line.
  const line = typeof e.loc?.line === 'number' ? e.loc.line + 1 : e.linePos?.[0]?.line;
  const hint = quotingHint(raw, line);
  if (!hint) return err;
  if (err.name === 'MarkdownError') e.hint = e.hint ? `${e.hint}\n${hint}` : hint;
  else e.message = `${e.message}\n${hint}`;
  return err;
}
