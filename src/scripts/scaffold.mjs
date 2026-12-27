#!/usr/bin/env node
/**
 * Scaffold the full DocKitty tree under a docs root.
 *
 * Mirrors velvet-tiger/common-docs `common-docs-scaffold`, with the Kitty
 * twists applied: section indexes are `README.md` (not `index.md`) and DO carry
 * frontmatter. Never overwrites an existing file.
 *
 * Usage:
 *   node scripts/scaffold.mjs [base]            # default base: docs
 *   node scripts/scaffold.mjs docs --sections context,architecture,guides
 *   node scripts/scaffold.mjs docs --index-basename index   # FR-001/FR-003
 *   node scripts/scaffold.mjs docs --astro-config site/astro.config.mjs
 *   node scripts/scaffold.mjs docs --preset operating-model   # #402
 *
 * `--preset operating-model` writes only that preset: an `operating-model/`
 * section index (a Hub, type Operations), a section index for each other folder
 * its pages go into (`operating-model/roles/`, `operations/`,
 * `operations/runbooks/`; #451) and the 12 operating-model template pages, with
 * preset measures and authoring prompts. It is refused with `--sections`
 * (exit 2), as is an unknown preset. Existing files are skipped.
 *
 * `--flag value` and `--flag=value` are the same; an unknown flag, an empty
 * value or a second base folder exits 2 and writes nothing (#450).
 *
 * The index names are read from the site's astro.config.* next to the docs folder;
 * with none, they are README and a warning says so. `--astro-config <path>` names a
 * config that lives elsewhere (missing or unloadable: exit 2).
 *
 * `--root <dir>`: the base folder, `--astro-config` and every section folder must
 * resolve inside this directory, or nothing is written and the command exits 2
 * (default: the working directory; #457).
 */
import { PathArgumentError, confine, confineAll, takeRoot } from '../lib/cli-paths.mjs';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
// Single source of truth (#49 IC-02/NFR-001): import the section→type derivation
// from `vocabulary-core.mjs` (fs-free `.mjs`, resolves under plain `node`) rather
// than carrying a hardcoded `expectedType` switch. The core additionally derives
// `presentations` → `Presentation`, which this tool's old switch omitted — an
// additive alignment with the canonical map (NFR-002).
import { expectedDocType } from '../lib/vocabulary-core.mjs';
import { scaffoldMeta, yamlValue } from './scaffold-meta.mjs';
import { StubArgError, parseStubArgs } from './stub-args.mjs';
import { announceIndexNames, resolveSiteIndexBasenames } from './site-index-names.mjs';
import { OPERATING_MODEL_TEMPLATES, renderTemplatePage, siteDocType } from '../lib/operating-model-templates.mjs';

/** An argument error: say why, write nothing, exit 2. */
function argumentError(message) {
  console.error(`✖ ${message}`);
  process.exit(2);
}

// One parser for both stub tools (#450): `--flag value` and `--flag=value` are
// the same, and an unknown flag or an empty value exits 2 instead of being read
// as the base folder.
let parsed;
let projectRoot;
try {
  const { root, args } = takeRoot(process.argv.slice(2));
  projectRoot = root;
  parsed = parseStubArgs(args, { values: ['sections', 'index-basename', 'astro-config', 'preset'] });
} catch (err) {
  if (!(err instanceof StubArgError) && !(err instanceof PathArgumentError)) throw err;
  argumentError(err.message);
}
const { positional, flags } = parsed;
if (positional.length > 1) argumentError(`expected one base folder, got ${positional.length}: ${positional.join(' ')}`);
const base = positional[0] ?? 'docs';
// #457: every path stays inside the project root; refuse before writing anything.
try {
  confineAll(projectRoot, [
    ['[base]', base],
    ['--astro-config', typeof flags['astro-config'] === 'string' ? flags['astro-config'] : undefined],
  ]);
  // Each section as the user typed it, so the message names it.
  for (const section of typeof flags.sections === 'string' ? flags.sections.split(',').map((x) => x.trim()) : []) {
    confine(projectRoot, `--sections ${section}:`, join(base, section));
  }
} catch (err) {
  if (!(err instanceof PathArgumentError)) throw err;
  argumentError(err.message);
}

// `--preset <id>` (#402). Only `operating-model` exists.
const PRESETS = ['operating-model'];
const presetFlag = (() => {
  if (flags.preset === undefined) return null;
  if (flags.sections !== undefined) argumentError('--preset writes only its own pages; do not combine --preset with --sections');
  const id = String(flags.preset);
  if (!PRESETS.includes(id)) argumentError(`unknown preset "${id}". Known presets: ${PRESETS.join(', ')}`);
  return id;
})();
const sectionsFlag = typeof flags.sections === 'string' ? flags.sections.split(',').map((s) => s.trim()) : null;
// FR-001/FR-007: the basename this tool scaffolds section indexes as. An
// existing site's config decides (its first name); a new tree has no config, so
// `--index-basename index` picks `index.md`, and `README` is the default
// (NFR-003). A flag that is not one of a configured site's names is an error.
const indexBasename = (() => {
  const flag = typeof flags['index-basename'] === 'string' ? flags['index-basename'] : undefined;
  try {
    const configPath = typeof flags['astro-config'] === 'string' ? flags['astro-config'] : undefined;
    const resolved = resolveSiteIndexBasenames(base, { tool: 'scaffold', configPath });
    announceIndexNames(resolved);
    const { names, fromConfig } = resolved;
    if (flag === undefined) return names[0];
    if (!fromConfig) return flag;
    const match = names.find((n) => n.toLowerCase() === flag.toLowerCase());
    if (match === undefined) {
      throw new Error(
        `[scaffold] --index-basename ${flag} is not one of the site's index names ${names.join(',')}. ` +
          'Remove the flag, or change indexBasename in the site config.',
      );
    }
    return match;
  } catch (err) {
    console.error(`✖ ${err.message}`);
    process.exit(2);
  }
})();
const indexFilename = `${indexBasename}.md`;

/**
 * A sensible `kind` placeholder for a scaffolded page (ADR-0009 vocabulary).
 * A section index is a `Hub`; otherwise the kind follows the section. `Reference`
 * is the neutral default — the author refines it.
 */
function expectedKind(relPath, isIndex) {
  if (isIndex) return 'Hub';
  const section = relPath.split(sep)[0];
  switch (section) {
    case 'adr': return 'ADR';
    case 'changelog': return 'Changelog';
    case 'guides': return 'How-To';
    case 'plans': return relPath.split(sep)[1] === 'features' ? 'Feature' : 'Planning';
    default: return 'Reference';
  }
}

// Section -> leaf files (README index is added automatically per directory).
const SECTIONS = {
  context: ['product.md', 'domain.md', 'stakeholders.md'],
  architecture: ['overview.md', 'data-model.md', 'api-design.md', 'infrastructure.md', 'services.md', 'constraints.md'],
  adr: ['template.md'],
  plans: ['roadmap.md', 'epics/', 'features/'],
  api: ['endpoints.md', 'authentication.md', 'errors.md', 'rate-limiting.md', 'changelog.md'],
  configuration: ['environment.md', 'feature-flags.md', 'secrets.md'],
  integrations: [],
  security: ['threat-model.md', 'auth.md', 'data-handling.md', 'vulnerability-management.md', 'incident-response.md'],
  guides: ['getting-started.md', 'development.md', 'deployment.md', 'testing.md', 'contributing.md'],
  operations: ['monitoring.md', 'disaster-recovery.md', 'capacity-planning.md', 'runbooks/'],
  migrations: [],
  changelog: [],
};

// `incident-response.md` is also the operating-model preset's incident runbook,
// so the two never write two incident runbooks side by side (#451).
const RUNBOOKS = ['deploy.md', 'rollback.md', 'scale.md', 'incident-response.md'];

const meta = scaffoldMeta();

function titleize(name) {
  return name.replace(/\.md$/, '').replace(/[-_/]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).trim();
}

function leafFrontmatter(relPath, title) {
  const type = expectedDocType(relPath.split(sep).join('/'));
  const typeLine = type ? `type: ${yamlValue(type)}\n` : '';
  return `---
title: ${yamlValue(title)}
description: TODO one sentence describing what this document contains.
doc_status: draft
${typeLine}kind: ${expectedKind(relPath, false)}
${meta}
---

# ${title}

TODO write this page.
`;
}

function indexFrontmatter(relPath, title, blurb, typeOverride) {
  const type = typeOverride ?? expectedDocType(relPath.split(sep).join('/'));
  const typeLine = type ? `type: ${yamlValue(type)}\n` : '';
  return `---
title: ${yamlValue(title)}
description: ${yamlValue(blurb)}
doc_status: draft
okf_version: "0.2"
${typeLine}kind: ${expectedKind(relPath, true)}
${meta}
---

# ${title}

${blurb}

TODO list and describe the files in this section.
`;
}

const written = [];
const skipped = [];

function write(relPath, content) {
  const full = join(base, relPath);
  // #457: every file is confined as well, so a section folder that is a symlink
  // out of the project is refused (exit 2), with the default sections and --preset
  // too. The files written before it stay; they are inside the project.
  try {
    confine(projectRoot, '[base]', full);
  } catch (err) {
    if (!(err instanceof PathArgumentError)) throw err;
    argumentError(`${err.message}${written.length ? ` Stopped after ${written.length} file(s) inside the project.` : ''}`);
  }
  if (existsSync(full)) { skipped.push(relPath); return; }
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
  written.push(relPath);
}

/**
 * The folders the operating-model templates go into, besides `operating-model/`
 * itself: `[folder, title, blurb, type when the site's registry derives none]`.
 * Every folder that holds a template is one of these (a test checks it).
 */
const PRESET_FOLDER_INDEXES = [
  ['operating-model/roles', 'Roles', 'The accountable roles of the organisation, one page per role.', 'Operations'],
  ['operations', 'Operations', 'How the system is run day to day, with its runbooks.', undefined],
  ['operations/runbooks', 'Runbooks', 'Step-by-step procedures for operating the system and responding to incidents.', undefined],
];

if (presetFlag === 'operating-model') {
  // The section is opt-in (its sections.yaml entry is a documented snippet).
  // Types follow the site's registry when it has one, as the gate derives them;
  // without an entry for the section, the index is Operations and each page
  // keeps its template's default.
  const sectionIndex = join('operating-model', indexFilename);
  const typeOf = (relPath, fallback) => siteDocType(relPath.split(sep).join('/'), base, fallback) ?? undefined;
  // Render every page before writing any, so a failed template read leaves
  // nothing half-written.
  const pages = [
    [
      sectionIndex,
      indexFrontmatter(
        sectionIndex,
        'Operating model',
        'How the organisation runs, with its structure, roles, governance, processes and policies.',
        typeOf(sectionIndex, 'Operations'),
      ),
    ],
    // A section index for every other folder the templates go into (#451), so
    // a site built from the preset has no section without a landing page.
    ...PRESET_FOLDER_INDEXES.map(([folder, title, blurb, fallbackType]) => {
      const rel = join(folder, indexFilename);
      return [rel, indexFrontmatter(rel, title, blurb, typeOf(rel, fallbackType))];
    }),
    ...OPERATING_MODEL_TEMPLATES.map((record) => [
      `${record.path}.md`,
      renderTemplatePage(record, { type: typeOf(`${record.path}.md`, record.defaultType) }),
    ]),
  ];
  for (const [relPath, content] of pages) write(relPath, content);
} else {
  writeDefaultTree();
}

/** The default DocKitty tree, as before #402. */
function writeDefaultTree() {
  // Bundle-root index (okf_version, exempt from `type`).
  write(indexFilename, `---
okf_version: "0.2"
title: Documentation
description: Master entry point for this project's documentation.
doc_status: draft
kind: Hub
${meta}
---

# Documentation

TODO one-paragraph project summary.

## Sections

TODO ordered directory listing with one-line descriptions.
`);

  const chosen = sectionsFlag ?? Object.keys(SECTIONS);
  for (const section of chosen) {
    const leaves = SECTIONS[section];
    if (!leaves) { console.warn(`⚠ unknown section "${section}" — skipped`); continue; }

    write(join(section, indexFilename), indexFrontmatter(join(section, indexFilename), titleize(section), `The ${section} section.`));

    for (const leaf of leaves) {
      if (leaf.endsWith('/')) {
        // nested directory with its own section index
        const sub = leaf.slice(0, -1);
        const rel = join(section, sub, indexFilename);
        write(rel, indexFrontmatter(rel, titleize(sub), `The ${section}/${sub} section.`));
        if (section === 'operations' && sub === 'runbooks') {
          for (const rb of RUNBOOKS) {
            const r = join(section, sub, rb);
            write(r, leafFrontmatter(r, titleize(rb)));
          }
        }
      } else {
        const rel = join(section, leaf);
        write(rel, leafFrontmatter(rel, titleize(leaf)));
      }
    }
  }
}

console.log(`✓ scaffolded ${written.length} file(s) under ${base}/`);
if (skipped.length) console.log(`  (skipped ${skipped.length} existing file(s))`);
