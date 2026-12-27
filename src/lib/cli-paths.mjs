// @ts-check
/**
 * Path containment for every `dockitty-*` command (#457, after #401).
 *
 * The commands read and write files at paths taken from their arguments. An
 * agent that passes a wrong or mistyped path must not make a command read or
 * write outside the project. So every path argument must resolve inside the
 * PROJECT ROOT: the working directory, or the directory given with `--root`.
 * Otherwise the command exits 2 with a usage error that names the argument.
 *
 * Paths are compared as REAL paths (symlinks resolved): a project reached
 * through a symlink is still inside, and a directory symlink that leads out of
 * the project is outside. Relative arguments still resolve against the working
 * directory, as before; `--root` only widens or narrows where they may lead.
 * `--root` itself is not confined: it is the explicit escape, for example
 * `--root ..` in a monorepo whose site runs from `site/` and reads `../docs`.
 *
 * Plain JS (no TypeScript) so the bare-Node bin scripts can import it.
 *
 * @module cli-paths
 */

import { existsSync, lstatSync, readlinkSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

/** The usage line every command lists for `--root`. */
export const ROOT_USAGE =
  '--root <dir>  every path argument must resolve inside this directory (default: the working directory)';

/**
 * An argument as it may be echoed in a log line: control characters (a newline
 * that would forge a second log line, an escape sequence) are written as
 * `\uXXXX`. Everything else is unchanged.
 *
 * @param {string} value
 * @returns {string}
 */
export function printable(value) {
  return String(value).replace(/[\u0000-\u001f\u007f-\u009f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

/** A path argument outside the project root, or a bad `--root`: exit 2. */
export class PathArgumentError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'PathArgumentError';
    this.exitCode = 2;
  }
}

/**
 * Does a path relative to the root leave it? `..` and `../x` leave; `..x`
 * stays. An absolute relative path is another drive or a UNC share (Windows
 * only: POSIX `relative` never returns one).
 *
 * @param {string} rel the result of `relative(root, target)`
 * @param {Pick<typeof path, 'sep' | 'isAbsolute'>} [p] the path flavour (for tests)
 * @returns {boolean}
 */
export function leavesRoot(rel, p = path) {
  return rel === '..' || rel.startsWith(`..${p.sep}`) || p.isAbsolute(rel);
}

/** Symlinks followed to resolve one path before it counts as a loop (Linux's limit). */
const MAX_LINK_HOPS = 40;

/**
 * Does an entry exist at `abs`, as itself? Unlike `existsSync`, which follows
 * links, a dangling symlink exists here: the command would write through it.
 *
 * @param {string} abs
 * @returns {boolean}
 */
function entryExists(abs) {
  try {
    lstatSync(abs);
    return true;
  } catch (error) {
    const code = /** @type {NodeJS.ErrnoException} */ (error).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return false;
    if (code === 'ELOOP') throw new PathArgumentError(`${printable(abs)} leads through a symlink loop`);
    throw error;
  }
}

/**
 * The real path of `abs`: symlinks resolved in its deepest existing entry,
 * with the part that does not exist yet appended as written (an output file
 * the command is about to create).
 *
 * The deepest existing entry may be a DANGLING symlink (#457): `map.json ->
 * ../outside/new.json` when `new.json` does not exist yet. Writing to it
 * creates the link's target, so the target is what must stay inside: the link
 * is read and its target resolved the same way, through any further links. A
 * symlink loop (one the system reports, or a chain of dangling links longer
 * than {@link MAX_LINK_HOPS}) is refused with a
 * {@link PathArgumentError}.
 *
 * @param {string} abs an absolute path
 * @returns {string}
 */
export function realPathOf(abs) {
  /** @type {string[]} */
  const missing = [];
  let current = abs;
  for (let hops = 0; ; ) {
    while (!entryExists(current)) {
      const parent = path.dirname(current);
      if (parent === current) break;
      missing.unshift(path.basename(current));
      current = parent;
    }
    if (existsSync(current)) return path.join(realpathSync(current), ...missing);
    // `current` is a symlink whose target does not exist (yet): follow it by hand.
    if (++hops > MAX_LINK_HOPS) throw new PathArgumentError(`${printable(abs)} leads through a symlink loop`);
    current = path.resolve(realpathSync(path.dirname(current)), readlinkSync(current));
  }
}

/**
 * The real path of a project root given as `value` (default: the working
 * directory). Throws a {@link PathArgumentError} when it is not a directory.
 *
 * @param {string | undefined} value the `--root` value, if any
 * @param {string} [cwd]
 * @returns {string}
 */
export function resolveRoot(value, cwd = process.cwd()) {
  const abs = path.resolve(cwd, value ?? '.');
  if (!existsSync(abs) || !statSync(abs).isDirectory()) {
    throw new PathArgumentError(`--root ${printable(String(value))} is not a directory`);
  }
  return realpathSync(abs);
}

/**
 * Take `--root <dir>` (or `--root=<dir>`) out of a command's arguments, so the
 * command's own parser never sees it. Giving it twice is an error.
 *
 * @param {readonly string[]} args the arguments, without `node` and the script
 * @param {string} [cwd]
 * @returns {{ root: string, args: string[] }} the real project root, and the rest
 */
export function takeRoot(args, cwd = process.cwd()) {
  /** @type {string[]} */
  const rest = [];
  /** @type {string | undefined} */
  let value;
  const set = (/** @type {string} */ v) => {
    // A second --root is refused rather than silently winning: which one was meant?
    if (value !== undefined) throw new PathArgumentError('give --root once');
    value = v;
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--root') {
      const next = args[i + 1];
      if (next === undefined || next.startsWith('--')) throw new PathArgumentError('--root needs a value: --root <dir>');
      set(next);
      i++;
    } else if (arg.startsWith('--root=')) {
      const v = arg.slice('--root='.length);
      if (v === '') throw new PathArgumentError('--root needs a value: --root <dir>');
      set(v);
    } else {
      rest.push(arg);
    }
  }
  return { root: resolveRoot(value, cwd), args: rest };
}

/**
 * Is `value`, resolved against `cwd`, inside `root` (compared as real paths)?
 *
 * @param {string} root the real project root
 * @param {string} value
 * @param {string} [cwd]
 * @returns {boolean}
 */
export function isInside(root, value, cwd = process.cwd()) {
  let real;
  try {
    real = realPathOf(path.resolve(cwd, value));
  } catch (error) {
    // A symlink loop resolves nowhere: refuse it, under the argument's name.
    if (error instanceof PathArgumentError) return false;
    throw error;
  }
  return !leavesRoot(path.relative(root, real));
}

/**
 * Confine one path argument. Returns it resolved against `cwd` (not the real
 * path, so messages and relative output read as before), or throws a
 * {@link PathArgumentError} that names the argument.
 *
 * @param {string} root the real project root
 * @param {string} name how the argument is named in the usage, e.g. `--dist` or `<dist-dir>`
 * @param {string} value the argument as given
 * @param {string} [cwd]
 * @returns {string}
 */
export function confine(root, name, value, cwd = process.cwd()) {
  if (!isInside(root, value, cwd)) {
    throw new PathArgumentError(
      `${name} ${printable(value)} is outside the project root ${printable(root)}. Run the command from the project root, or pass --root <dir>.`,
    );
  }
  return path.resolve(cwd, value);
}

/**
 * Confine an optional argument: `undefined` passes through.
 *
 * @param {string} root
 * @param {string} name
 * @param {string | undefined} value
 * @param {string} [cwd]
 * @returns {string | undefined}
 */
export function confineOptional(root, name, value, cwd = process.cwd()) {
  return value === undefined ? undefined : confine(root, name, value, cwd);
}

/**
 * Confine every path argument of a command, in the order given: each entry is
 * the argument's name and its value, which may be absent or a list (a
 * repeatable option, or positional roots). Throws on the first one outside.
 *
 * @param {string} root the real project root
 * @param {Array<[string, string | readonly string[] | undefined | null]>} entries
 * @param {string} [cwd]
 */
export function confineAll(root, entries, cwd = process.cwd()) {
  for (const [name, value] of entries) {
    if (value === undefined || value === null) continue;
    for (const v of typeof value === 'string' ? [value] : value) confine(root, name, v, cwd);
  }
}

/**
 * The project root and the remaining arguments for a bin script, or exit 2 with
 * the message on a bad `--root`. For a script whose own parser runs next.
 *
 * @param {readonly string[]} args
 * @param {string} prefix the command's message prefix, e.g. `[dockitty-pdf]`
 * @returns {{ root: string, args: string[] }}
 */
export function rootOrExit(args, prefix) {
  try {
    return takeRoot(args);
  } catch (error) {
    exitOnPathError(error, prefix);
    throw error;
  }
}

/**
 * When `error` is a {@link PathArgumentError}, print it and exit 2. Otherwise
 * return, and let the caller handle it.
 *
 * @param {unknown} error
 * @param {string} prefix
 */
export function exitOnPathError(error, prefix) {
  if (error instanceof PathArgumentError) {
    process.stderr.write(`${prefix} ${error.message}\n`);
    process.exit(2);
  }
}
