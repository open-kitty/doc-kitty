/**
 * The argument parser the stub tools share (`new-doc.mjs`, `scaffold.mjs`), so
 * both read a command line the same way (#450):
 *
 *  - `--name value` and `--name=value` are the same for a flag that takes a value;
 *  - a value flag with no value, or an empty one (`--title ""`), is refused;
 *  - a flag that takes no value (`--section`) refuses `--section=x` and never
 *    takes the next argument as its value;
 *  - an unknown flag is refused instead of being read as a value or a folder.
 *
 * Errors are thrown as {@link StubArgError}; the tool prints the message and
 * exits 2, writing nothing.
 */

/** A command-line mistake: the tool prints it and exits 2. */
export class StubArgError extends Error {}

/**
 * @param {string[]} argv the arguments after the script
 * @param {{ values: string[], booleans?: string[] }} spec flag names without `--`
 * @returns {{ positional: string[], flags: Record<string, string | true> }}
 * @throws {StubArgError}
 */
export function parseStubArgs(argv, { values, booleans = [] }) {
  /** @type {string[]} */
  const positional = [];
  /** @type {Record<string, string | true>} */
  const flags = {};
  const known = [...values, ...booleans].map((n) => `--${n}`).join(', ');
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const name = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
    if (booleans.includes(name)) {
      if (eq !== -1) throw new StubArgError(`--${name} takes no value`);
      flags[name] = true;
      continue;
    }
    if (!values.includes(name)) throw new StubArgError(`unknown option --${name}. Known options: ${known}`);
    let value;
    if (eq !== -1) value = arg.slice(eq + 1);
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) value = argv[++i];
    if (value === undefined || value.trim() === '') throw new StubArgError(`--${name} needs a value`);
    flags[name] = value;
  }
  return { positional, flags };
}
