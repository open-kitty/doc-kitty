#!/usr/bin/env node
/**
 * Build-free citation-catalog validator for DocKitty.
 * Runs in the `doc-sanity` CI lane (no `astro build`, NFR-002).
 *
 * Usage:
 *   node src/scripts/validate-catalog.mjs [<root> ...]   # default: docs example/docs
 *
 * For each root it loads that root's catalog (`<root>/_meta/bibliography.yaml`
 * and `<root>/_meta/tools.yaml`), then walks every `.md`/`.mdx` under the root
 * and resolves each `external_references` entry:
 *
 *   - inline `{ url, title, note? }`  → self-contained, no catalog lookup
 *   - catalog `{ type: biblio, id }`  → must exist in bibliography[id]
 *   - catalog `{ type: tool,   id }`  → must exist in tools[id]
 *
 * A missing id or an unknown catalog `type` (anything but `biblio`/`tool`) is a
 * blocking ERROR — the same verdict the TS `resolveCitation` (src/lib/metadata.ts)
 * throws at build. This module deliberately RE-IMPLEMENTS that resolution rather
 * than importing the toolkit (which pulls Astro and cannot run in bare Node);
 * parity between the two is the contract (contracts/catalog-and-citation.contract.md)
 * and is asserted by src/tests/catalog.test.ts. `gray-matter` (the same YAML
 * engine the sibling validate-frontmatter.mjs gate uses) parses page
 * frontmatter. The catalog files are read by the shared catalog reader
 * (`../lib/yaml-catalog.mjs`), with the parser the build's `file()` loader
 * uses, so a leading `---`, a BOM or CRLF reads as it does in the build, and a
 * second YAML document is an error rather than silently lost records (#435).
 *
 * Folders the site leaves out of the build (ADR-0070, `exclude` in
 * `defineDocKittyIntegrations`) are not checked either (#436): the gate reads
 * the list from the site config next to each root (or `--astro-config <path>`),
 * as `validate-frontmatter` does, and registers it with the shared docs walk.
 * A site config that exists but cannot be evaluated fails the root.
 *
 * It also resolves each page's `tom_classification` (ADR-0080) against the root's
 * measures catalog: `<root>/_meta/measures.yaml` when present, else the shipped
 * default. Unlike citations, this check does NOT re-implement anything: the
 * measures core and loader are bare-Node safe, so the gate imports the very
 * module the build routes use, and the two cannot disagree on a verdict
 * (NFR-002, pinned by measures-parity.test.ts). The message is the same too,
 * except that the gate names a page from the repository root
 * (`example/docs/x.md`) and the build from the docs root (`x.md`). A malformed
 * consumer catalog is reported even when no page uses it. An empty consumer
 * measures catalog is a warning, printed before any problem (#439).
 *
 * It also checks the root's optional sub-processor catalog,
 * `<root>/_meta/subprocessors.yaml` (ADR-0086). This does NOT re-implement
 * anything either: the gate calls `checkSubprocessorCatalog`, the one entry point
 * the build integration calls too, and passes its problems through untouched, so
 * the two report the same problems in the same words. Only the catalog's name in
 * a message differs: the gate names it from the repository root. A root without
 * the file adds nothing.
 *
 * Usage:
 *   node src/scripts/validate-catalog.mjs [--astro-config <path>] [<root> ...]
 */
import { confineAll, takeRoot } from '../lib/cli-paths.mjs';
import { readdirSync, readFileSync, existsSync, realpathSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { walkMarkdownPaths } from '../lib/docs-walk.mjs';
import { pathToFileURL } from 'node:url';
import matter from 'gray-matter';
import { buildMeasuresIndex, classificationProblems } from '../lib/measures-core.mjs';
import { readMeasuresCatalog } from '../lib/measures-loader.mjs';
import { checkSubprocessorCatalog } from '../lib/subprocessors-loader.mjs';
import { readYamlCatalog } from '../lib/yaml-catalog.mjs';
import { resolveSiteExclusions } from './site-index-names.mjs';

/** The two catalog collections and the field that keys each record. */
const CATALOG_TYPES = ['biblio', 'tool'];

/**
 * Every docs page under `dir`, as paths from `dir`: the shared docs-page walk
 * (no `log.md`, dot or `_meta` entries). An unreadable `dir` still throws, so the
 * caller reports it instead of treating it as an empty tree.
 */
function walk(dir) {
  readdirSync(dir);
  return walkMarkdownPaths(resolve(dir)).map((rel) => join(dir, rel));
}

/**
 * Read a catalog registry file (a top-level YAML list) with the shared catalog
 * reader. Returns `[]` for a missing or empty file, so a root without that
 * catalog simply has no records (and any citation into it then reports as an
 * unresolved id — the correct, build-fatal verdict). Throws on a file that
 * cannot be read or is not a list.
 */
function loadCatalogFile(path) {
  if (!existsSync(path)) return [];
  // The build reads these with Astro's file() loader, so parse as it does.
  const read = readYamlCatalog(path, { asAstroFile: true });
  if (read.problem) throw new Error(read.problem);
  // A bare `---` parses to null, which the build's file() loader cannot load
  // (it throws); an empty or comment-only file loads no records there.
  if (read.markerOnly) {
    throw new Error('holds only a document marker (`---`) and no records, which the build cannot load: list the records, or delete the file');
  }
  if (read.empty || read.data == null) return [];
  if (!Array.isArray(read.data)) {
    throw new Error(`catalog file must be a YAML list of records, got ${typeof read.data}`);
  }
  return read.data;
}

/**
 * Build the id-keyed catalog for a root and collect structural problems
 * (missing required fields, duplicate ids). Mirrors `buildCatalog` +
 * the record shapes in src/lib/catalog.ts / schema.ts.
 */
function loadCatalog(root, problems) {
  const bibliography = Object.create(null);
  const tools = Object.create(null);

  const register = (records, collection, required, label, keyed) => {
    for (const record of records) {
      if (record == null || typeof record !== 'object') {
        problems.push(`${label}: a record is not a mapping (${JSON.stringify(record)})`);
        continue;
      }
      for (const field of required) {
        if (record[field] === undefined || record[field] === null || record[field] === '') {
          problems.push(`${label}: record "${record.id ?? '?'}" is missing required "${field}"`);
        }
      }
      const id = record.id;
      if (id instanceof Date || (id !== undefined && id !== null && id !== '' && typeof id !== 'string')) {
        // The build's schema takes only a string id (YAML reads 2026-01-01 as a date).
        problems.push(`${label}: record id ${JSON.stringify(id)} is not a string; quote it (id: "...")`);
        continue;
      }
      if (typeof id !== 'string' || id === '') continue;
      if (id in keyed) {
        problems.push(`${label}: duplicate id "${id}" (${collection} ids must be unique)`);
        continue;
      }
      keyed[id] = record;
    }
  };

  const bibPath = join(root, '_meta', 'bibliography.yaml');
  const toolsPath = join(root, '_meta', 'tools.yaml');
  try {
    register(loadCatalogFile(bibPath), 'bibliography', ['id', 'title', 'url'], relative('.', bibPath), bibliography);
  } catch (err) {
    problems.push(`${relative('.', bibPath)}: ${err.message}`);
  }
  try {
    register(loadCatalogFile(toolsPath), 'tools', ['id', 'name', 'url'], relative('.', toolsPath), tools);
  } catch (err) {
    problems.push(`${relative('.', toolsPath)}: ${err.message}`);
  }

  return { bibliography, tools };
}

/**
 * Re-implementation of resolveCitation (src/lib/metadata.ts) for one entry.
 * Returns an error string, or null when the entry resolves.
 */
function resolveEntry(entry, catalog) {
  if (entry == null || typeof entry !== 'object') {
    return `external_reference is not a mapping (${JSON.stringify(entry)})`;
  }
  // Inline reference: self-contained, no catalog lookup, no citation key.
  if ('url' in entry && !('type' in entry && 'id' in entry)) {
    return null;
  }
  const { type, id } = entry;
  if (type === 'biblio') {
    return id in catalog.bibliography
      ? null
      : `no bibliography entry for id "${id}" (build-fatal, FR-008)`;
  }
  if (type === 'tool') {
    return id in catalog.tools ? null : `no tool entry for id "${id}" (build-fatal, FR-008)`;
  }
  return `unknown catalog type "${type}" (expected ${CATALOG_TYPES.map((t) => `"${t}"`).join(' or ')}) (build-fatal, FR-008)`;
}

/**
 * Validate every catalog citation and TOM classification under `root` against
 * `root`'s catalogs, and `root`'s sub-processor catalog. Returns how many
 * references, classified pages and sub-processor records it checked.
 *
 * Pages in a folder the site excludes (ADR-0070) are not checked: the list is
 * read from the site config next to `root` (or `options.astroConfig`).
 *
 * @param {string} root
 * @param {string[]} problems collects every problem
 * @param {{ warnings?: string[], astroConfig?: string, log?: (line: string) => void }} [options]
 *   `warnings` collects advice that does not fail the gate; `log` receives the
 *   line naming the excluded folders, when there are any
 * @returns {{ citations: number, measures: number, subprocessors: number }}
 */
export function validateRoot(root, problems, options = {}) {
  const { warnings = [], astroConfig, log = () => {} } = options;
  try {
    const { excludeSource } = resolveSiteExclusions(root, { configPath: astroConfig, tool: 'dk-validate-catalog' });
    if (excludeSource) log(`${root}: ${excludeSource}`);
  } catch (err) {
    problems.push(`${root}: ${err.message}`);
    return { citations: 0, measures: 0, subprocessors: 0 };
  }
  const catalog = loadCatalog(root, problems);
  const measuresCatalog = readMeasuresCatalog(resolve(root));
  problems.push(...measuresCatalog.problems);
  warnings.push(...measuresCatalog.warnings);
  const measures = buildMeasuresIndex(measuresCatalog.records);
  const subprocessorCatalog = checkSubprocessorCatalog(
    resolve(root),
    relative('.', join(root, '_meta', 'subprocessors.yaml')).split('\\').join('/'),
  );
  problems.push(...subprocessorCatalog.problems);
  const subprocessors = subprocessorCatalog.records.length;

  let files;
  try {
    files = walk(root);
  } catch (err) {
    problems.push(`cannot read docs dir "${root}": ${err.message}`);
    return { citations: 0, measures: 0, subprocessors };
  }

  let citations = 0;
  let classified = 0;
  for (const file of files) {
    const rel = relative(root, file).split('\\').join('/');
    if (/(^|\/)log\.md$/i.test(rel)) continue; // reserved, frontmatter-free
    const raw = readFileSync(file, 'utf8');
    let parsed;
    try {
      parsed = matter(raw);
    } catch (err) {
      problems.push(`${relative('.', file)}: unparseable frontmatter — ${err.message}`);
      continue;
    }
    const tom = parsed.data?.tom_classification;
    if (tom !== undefined) {
      classified++;
      const page = relative('.', file).split('\\').join('/');
      problems.push(...classificationProblems(tom, measures, page, measuresCatalog.source));
    }
    const refs = parsed.data?.external_references;
    if (!Array.isArray(refs)) continue;
    for (const entry of refs) {
      // Only catalog references consume a citation key; inline ones are skipped
      // by resolveEntry but still counted as processed references.
      citations++;
      const problem = resolveEntry(entry, catalog);
      if (problem) problems.push(`${relative('.', file)}: ${problem}`);
    }
  }
  return { citations, measures: classified, subprocessors };
}

/** CLI entry point: validate each given root (default `docs` + `example/docs`). */
export function run(argv) {
  let projectRoot;
  let args;
  try {
    ({ root: projectRoot, args } = takeRoot(argv.slice(2)));
  } catch (err) {
    console.error(`✖ ${err.message}`);
    process.exit(2);
  }
  let astroConfig;
  const roots = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--astro-config' || arg.startsWith('--astro-config=')) {
      const value = arg === '--astro-config' ? args[++i] : arg.slice('--astro-config='.length);
      if (!value || value.startsWith('--')) {
        console.error('✖ --astro-config needs a value: --astro-config <path>');
        process.exit(2);
      }
      astroConfig = value;
    } else if (arg.startsWith('--')) {
      console.error(`✖ unknown option ${arg}. Usage: validate-catalog [--astro-config <path>] [--root <dir>] [<root> ...]`);
      process.exit(2);
    } else {
      roots.push(arg);
    }
  }
  if (roots.length === 0) roots.push('docs', 'example/docs');
  // #457: every path argument stays inside the project root (`--root`, default
  // the working directory); a path outside exits 2.
  try {
    confineAll(projectRoot, [
      ['<root>', roots],
      ['--astro-config', astroConfig],
    ]);
  } catch (err) {
    console.error(`✖ ${err.message}`);
    process.exit(2);
  }

  const problems = [];
  const warnings = [];
  let total = 0;
  let classifiedTotal = 0;
  let subprocessorTotal = 0;
  for (const root of roots) {
    const { citations, measures, subprocessors } = validateRoot(root, problems, { warnings, astroConfig, log: (line) => console.log(line) });
    total += citations;
    classifiedTotal += measures;
    subprocessorTotal += subprocessors;
  }

  for (const w of warnings) console.warn(`⚠ ${w}`);
  if (problems.length) {
    console.error(`✖ catalog validation failed (${problems.length} problem(s)):`);
    for (const p of problems) console.error(`    - ${p}`);
    process.exit(1);
  }
  console.log(
    `✓ ${total} external reference(s), ${classifiedTotal} TOM classification(s) and ${subprocessorTotal} sub-processor record(s) resolve across ${roots.length} root(s): ${roots.join(', ')}${warnings.length ? ` (${warnings.length} warning(s))` : ''}.`,
  );
}

// Run the CLI only when invoked directly, so the module can be imported by tests.
// CLI guard. Compare against the REAL path of argv[1]: when the package is
// installed behind a symlink (pnpm's node_modules, or a node_modules/.bin shim),
// import.meta.url is the resolved path while argv[1] keeps the symlink path, so a
// plain comparison would never match and the gate would exit 0 having done nothing.
function invokedDirectly() {
  try {
    return import.meta.url === pathToFileURL(realpathSync(process.argv[1] ?? '')).href;
  } catch {
    return false;
  }
}

if (invokedDirectly()) {
  run(process.argv);
}
