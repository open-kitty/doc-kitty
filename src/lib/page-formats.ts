/**
 * The links a page offers to machines (page-chrome FR-001, FR-019, FR-021 to FR-024):
 * the site's machine entry points, this page's formats and its source file. Pure, no
 * Astro imports: `page-formats-route.ts` feeds it from the running build, and the
 * footer and the head render from the same result, so they cannot disagree.
 */
import { posix } from 'node:path';
import { isGeneratedStamp } from './generator-stamp.mjs';
import type { ChromeOptions, RepositorySettings } from './chrome-options.js';
import { normalizeBasePrefix } from './integrations/shared.js';
import type { DocKittyFrontmatter, IndexBasenameOption } from './metadata.js';
import { isDraftEntry, pageSourceId, slugFromEntryId } from './metadata.js';
import { bundlePathOf, hasBody, overviewPathOf } from './okf-export/core.mjs';
import { atomEligible } from './routes/atom-eligible.js';
import type { ServedSurfaces } from './served-surfaces.js';

export interface MachineEntryPoint {
  label: string;
  /** Site-absolute, without the base. */
  path: string;
}

export interface PageFormatLink {
  label: 'JSON' | 'OKF' | 'Atom';
  href: string;
  type: string;
}

export interface HeadAlternate {
  type: string;
  title: string;
  href: string;
}

/** A docs collection entry. A page the collection does not hold, such as a 404, has none. */
export interface PageEntry {
  id: string;
  data: DocKittyFrontmatter;
  /** The source file, relative to the project root. */
  filePath?: string;
  /** The Markdown body, without its frontmatter, as the docs collection holds it. */
  body?: string;
}

/** What the site serves, in footer order: the toolkit's surfaces, then the site's own (#595). `surfaces` is undefined when detection has not run. */
export function machineEntryPoints(surfaces: ServedSurfaces | undefined): MachineEntryPoint[] {
  if (!surfaces) return [];
  const all: Array<[boolean, string, string]> = [
    [surfaces.llms, 'LLM index', '/llms.txt'],
    [surfaces.agentIndex, 'Agent API', '/api/index.json'],
    [surfaces.contentGraph, 'Content graph', '/api/content-graph.json'],
    [surfaces.rss, 'RSS', '/rss.xml'],
    [surfaces.sitemap, 'Sitemap', '/sitemap-index.xml'],
    [surfaces.bibliography, 'Bibliography', '/api/bibliography.json'],
    [surfaces.scenarios, 'Scenarios', '/api/scenarios.json'],
    [surfaces.okf, 'OKF bundle', '/okf/index.md'],
  ];
  return [
    ...all.filter(([served]) => served).map(([, label, path]) => ({ label, path })),
    ...(surfaces.extra ?? []).map(({ label, path }) => ({ label, path })),
  ];
}

const encodePath = (rel: string): string => rel.split('/').map(encodeURIComponent).join('/');

/** The page's OKF node id: its source path below the docs folder, without the extension. */
function nodeIdOf(filePath: string | undefined, docsDir: string): string | undefined {
  if (filePath === undefined) return undefined;
  const prefix = docsDir === '' ? '' : `${docsDir}/`;
  return filePath.startsWith(prefix) ? filePath.slice(prefix.length).replace(/\.mdx?$/i, '') : undefined;
}

/**
 * The page's file in the OKF bundle (ADR-0099, #565). An index page whose README
 * has a body links that body, exported as the concept page `<id>.md`
 * (`overviewPathOf`, #238): it is this page as data. A body-less index links its
 * section listing (`index.md`), which is all it has; so does every other page its
 * own file.
 */
export function okfPathOf(nodeId: string, body: string | undefined, indexBasename?: IndexBasenameOption): string {
  const overview = body !== undefined && hasBody(body) ? overviewPathOf(nodeId, indexBasename) : undefined;
  return overview ?? bundlePathOf(nodeId, indexBasename);
}

export interface PageFormatInput {
  entry: PageEntry | undefined;
  surfaces: ServedSurfaces | undefined;
  options: Pick<ChromeOptions, 'pageFormats'>;
  /** The Astro `base`. */
  base: string;
  /** The docs folder, relative to the project root as `entry.filePath` is. */
  docsDir: string;
  indexBasename?: IndexBasenameOption;
}

/**
 * This page's formats. None for a page outside the docs collection, or for a draft
 * even when `DK_PUBLISH_DRAFTS=on` renders it, and for a page with `agent.discoverable: false`
 * (its source link stays: that is for reading the file).
 */
export function pageFormatLinks({ entry, surfaces, options, base, docsDir, indexBasename }: PageFormatInput): PageFormatLink[] {
  if (!entry || !surfaces || isDraftEntry(entry)) return [];
  // An author who opted out of agent discovery does not want machine formats advertised.
  if (entry.data.agent?.discoverable === false) return [];
  const prefix = normalizeBasePrefix(base);
  const pageId = encodePath(pageSourceId(slugFromEntryId(entry.id)));
  const links: PageFormatLink[] = [];
  if (surfaces.agentPages) links.push({ label: 'JSON', href: `${prefix}/api/pages/${pageId}.json`, type: 'application/json' });
  const nodeId = nodeIdOf(entry.filePath, docsDir);
  if (surfaces.okf && nodeId !== undefined) {
    links.push({ label: 'OKF', href: `${prefix}/okf/${encodePath(okfPathOf(nodeId, entry.body, indexBasename))}`, type: 'text/markdown' });
  }
  if (options.pageFormats.atom && surfaces.pageAtom && atomEligible(entry)) {
    links.push({ label: 'Atom', href: `${prefix}/api/pages/${pageId}.atom.xml`, type: 'application/atom+xml;type=entry' });
  }
  return links;
}

/** The head's `<link rel="alternate">` tags: the served feeds, then one per format, in that fixed order. */
export function headAlternates(surfaces: ServedSurfaces | undefined, formats: readonly PageFormatLink[], base: string): HeadAlternate[] {
  const prefix = normalizeBasePrefix(base);
  return [
    ...(surfaces?.rss ? [{ type: 'application/rss+xml', title: 'RSS', href: `${prefix}/rss.xml` }] : []),
    ...(surfaces?.llms ? [{ type: 'text/plain', title: 'llms.txt', href: `${prefix}/llms.txt` }] : []),
    ...formats.map(({ label, href, type }) => ({ type, title: label, href })),
  ];
}

const SOURCE_VIEW: Record<NonNullable<RepositorySettings['provider']>, string> = {
  github: 'https://github.com/{repo}/blob/{branch}/{path}',
  gitlab: 'https://gitlab.com/{repo}/-/blob/{branch}/{path}',
  bitbucket: 'https://bitbucket.org/{repo}/src/{branch}/{path}',
};

/**
 * The page's source file on its host. None without repository settings, for a
 * generated page (its file is not what an author edits), for a draft, or for a page
 * with no file. A self-hosted server's URL comes from the site's own template (#579).
 */
export function sourceLink(entry: PageEntry | undefined, repository: RepositorySettings | undefined): string | undefined {
  if (!entry || !repository || !entry.filePath || isDraftEntry(entry)) return undefined;
  if (isGeneratedStamp(entry.data.generated?.by)) return undefined;
  const siteDir = (repository.siteDir ?? '').replace(/^(?:\.?\/)+|\/+$/g, '').replace(/^\.$/, '');
  // A docs tree outside the site's folder (`docsDir: '../docs'`) gives a file
  // path that climbs out of `siteDir`. Resolve it to the repo-relative path, so
  // the URL names the file as the host does when it is copied or read by a
  // machine, not only after a browser removes the dot segments (ADR-0093's `site/`).
  const file = posix.normalize(siteDir === '' ? entry.filePath : `${siteDir}/${entry.filePath}`);
  if (file === '..' || file.startsWith('../')) return undefined;
  const values: Record<string, string> = { repo: repository.repo, branch: encodePath(repository.branch), path: encodePath(file) };
  // One pass, so a value that itself contains braces is never expanded again.
  return (repository.sourceUrlTemplate ?? SOURCE_VIEW[repository.provider]).replace(/\{(repo|branch|path)\}/g, (_, name: string) => values[name] ?? '');
}
