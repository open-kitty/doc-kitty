/**
 * Page comments (ADR-0094): the `feedback.comments` site option, the `feedback`
 * frontmatter key, and the one decision of whether a page gets a comments block.
 *
 * The only provider is the hosted giscus (https://giscus.app), which stores every
 * thread in the GitHub Discussions of a repository the site names. The toolkit
 * stores nothing and runs no identity stack. Comments are off unless a site sets
 * `feedback.comments`, and nothing here names a repository or a category: every
 * value comes from the site, or from a page.
 *
 * Pure: no Astro, no Node built-ins. `chrome-options.ts` validates the site
 * option with it, and the PageComments slot resolves a page with it.
 */
import { isGeneratedStamp } from './generator-stamp.mjs';

/** The giscus mappings a site or a page may choose. `number` is per page only. */
export const GISCUS_MAPPINGS = ['specific', 'pathname', 'url', 'title', 'og:title', 'number'] as const;
export type GiscusMapping = (typeof GISCUS_MAPPINGS)[number];

/** When the comments load: on the reader's click (default), or once the block is in view. */
export const COMMENTS_LOAD_MODES = ['click', 'visible'] as const;
export type CommentsLoadMode = (typeof COMMENTS_LOAD_MODES)[number];

/** The giscus settings a site sets under `feedback.comments.giscus`. */
export interface GiscusInput {
  /** `owner/name` of the repository whose Discussions hold the threads. Defaults to `repository.repo` on a GitHub site. */
  repo?: string;
  /** The repository's node id, from https://giscus.app (`R_…`). */
  repoId: string;
  /** The discussion category name. */
  category: string;
  /** The category's node id, from https://giscus.app (`DIC_…`). */
  categoryId: string;
  /** How a page finds its thread. Default `specific`: the page's slug, with `termPrefix`. */
  mapping?: Exclude<GiscusMapping, 'number'>;
  /** Put before every `specific` term, so sites that share a category never share a thread. */
  termPrefix?: string;
  /** giscus strict title matching (a SHA-1 of the term). Default `true`. */
  strict?: boolean;
  /** The reactions bar on the first post. Default `true`. */
  reactions?: boolean;
  /** Where the comment box sits. Default `bottom`. */
  inputPosition?: 'top' | 'bottom';
  /** The widget's language, a giscus language code. Default `en`. */
  lang?: string;
  /**
   * The widget theme in the site's light and dark modes: a giscus theme name or an
   * absolute `https://` URL of a giscus theme sheet. One value for both modes, or
   * `{ light, dark }`. Default `{ light: 'light', dark: 'dark' }`.
   */
  theme?: string | { light: string; dark: string };
}

/** The reader-facing text of the block. Every key is optional. */
export interface CommentsLabels {
  heading?: string;
  /**
   * The site's own note, shown before the disclosure: a translation of it, a
   * moderation rule. It adds to the third-party facts and never replaces them.
   */
  disclosure?: string;
  load?: string;
  fallback?: string;
}

/** `feedback.comments` as a site sets it. */
export interface CommentsInput {
  provider: 'giscus';
  giscus: GiscusInput;
  /** Default `click`: nothing is requested from giscus.app until the reader asks. */
  load?: CommentsLoadMode;
  /** Registry section ids (a page's first path segment) that get comments. Omit for every section. */
  sections?: string[];
  labels?: CommentsLabels;
}

/** `feedback` as a site sets it. */
export interface FeedbackInput {
  comments?: CommentsInput;
}

/**
 * The page's `feedback` frontmatter. `false` (or `comments: false`) leaves the page
 * without comments. An object pins the thread (`term` or `number`) or points the
 * page at another repository or category; it never turns comments on for a site
 * that has not.
 */
export type PageFeedback = false | { comments?: false | PageCommentsOverride };

export interface PageCommentsOverride {
  /** A `specific` term for this page, used as is (no `termPrefix`). Keeps a moved page on its thread. */
  term?: string;
  /** An existing discussion number: the page uses that thread. */
  number?: number;
  mapping?: Exclude<GiscusMapping, 'number'>;
  repo?: string;
  repoId?: string;
  category?: string;
  categoryId?: string;
}

/** The resolved giscus settings a page's client receives. */
export interface GiscusClientConfig {
  repo: string;
  repoId: string;
  category: string;
  categoryId: string;
  mapping: GiscusMapping;
  /** Set for `specific` and `number`; giscus computes the term for the others. */
  term?: string;
  strict: boolean;
  reactions: boolean;
  inputPosition: 'top' | 'bottom';
  lang: string;
  theme: { light: string; dark: string };
}

/** Everything the slot renders for one page. */
export interface PageComments {
  load: CommentsLoadMode;
  giscus: GiscusClientConfig;
  /** The direct "Discuss on GitHub" link; the client narrows it to the thread once giscus names it. */
  fallbackUrl: string;
  labels: Required<Omit<CommentsLabels, 'disclosure'>> & { disclosure?: string };
}

const DEFAULT_LABELS = { heading: 'Comments', load: 'Load comments', fallback: 'Discuss on GitHub' } as const;
const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const THEME_NAME_PATTERN = /^[a-z0-9_]+$/;
const LANG_PATTERN = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;
const SITE_GISCUS_KEYS = ['repo', 'repoId', 'category', 'categoryId', 'mapping', 'termPrefix', 'strict', 'reactions', 'inputPosition', 'lang', 'theme'];
const PAGE_KEYS = ['term', 'number', 'mapping', 'repo', 'repoId', 'category', 'categoryId'];

function fail(message: string): never {
  throw new Error(`[dk-config] ${message}`);
}

function assertObject(value: unknown, key: string, keys: readonly string[]): asserts value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(`${key} must be an object with ${keys.join(', ')}`);
  const extra = Object.keys(value).find((name) => !keys.includes(name));
  if (extra !== undefined) fail(`unknown key "${extra}" under ${key}; expected ${keys.join(', ')}`);
}

function assertString(value: unknown, key: string, { optional = false } = {}): void {
  if (optional && value === undefined) return;
  if (typeof value !== 'string' || value.trim() === '') fail(`${key} must be a non-empty string`);
}

function assertBoolean(value: unknown, key: string): void {
  if (value !== undefined && typeof value !== 'boolean') fail(`${key} must be a boolean`);
}

function assertOneOf(value: unknown, key: string, allowed: readonly string[]): void {
  if (value !== undefined && !allowed.includes(value as string)) fail(`${key} must be one of ${allowed.join(', ')}`);
}

function assertTheme(value: unknown, key: string): void {
  if (typeof value !== 'string' || !(THEME_NAME_PATTERN.test(value) || /^https:\/\/[^\s"'<>]+$/.test(value))) {
    fail(`${key} must be a giscus theme name (such as light or dark_dimmed) or an absolute https:// URL of a theme sheet`);
  }
}

function assertRepo(value: unknown, key: string): void {
  assertString(value, key);
  if (!REPO_PATTERN.test(value as string)) fail(`${key} must be owner/name`);
}

/**
 * Throw a `[dk-config]` error naming the first invalid `feedback` key, and return
 * the input. `repositoryRepo` is `repository.repo` on a GitHub site, the default
 * for `giscus.repo`.
 */
export function validateFeedbackOptions(input: unknown, repositoryRepo?: string): FeedbackInput | undefined {
  if (input === undefined) return undefined;
  assertObject(input, 'feedback', ['comments']);
  const comments = input.comments;
  if (comments === undefined) return input as FeedbackInput;
  assertObject(comments, 'feedback.comments', ['provider', 'giscus', 'load', 'sections', 'labels']);
  if (comments.provider !== 'giscus') fail('feedback.comments.provider must be giscus');
  assertOneOf(comments.load, 'feedback.comments.load', COMMENTS_LOAD_MODES);
  if (comments.sections !== undefined) {
    if (!Array.isArray(comments.sections) || comments.sections.length === 0) {
      fail('feedback.comments.sections must be a non-empty list of section ids; omit it for every section');
    }
    comments.sections.forEach((section, index) => assertString(section, `feedback.comments.sections[${index}]`));
  }
  if (comments.labels !== undefined) {
    const keys = ['heading', 'disclosure', 'load', 'fallback'];
    assertObject(comments.labels, 'feedback.comments.labels', keys);
    for (const name of keys) assertString(comments.labels[name], `feedback.comments.labels.${name}`, { optional: true });
  }
  const giscus = comments.giscus;
  assertObject(giscus, 'feedback.comments.giscus', SITE_GISCUS_KEYS);
  if (giscus.repo === undefined) {
    if (repositoryRepo === undefined) {
      fail('feedback.comments.giscus.repo is required unless repository.provider is github');
    }
  } else assertRepo(giscus.repo, 'feedback.comments.giscus.repo');
  for (const name of ['repoId', 'category', 'categoryId']) assertString(giscus[name], `feedback.comments.giscus.${name}`);
  if (giscus.mapping === 'number') {
    fail('feedback.comments.giscus.mapping cannot be number: every page would share one thread. Pin a number per page with feedback.comments.number');
  }
  assertOneOf(giscus.mapping, 'feedback.comments.giscus.mapping', GISCUS_MAPPINGS.filter((m) => m !== 'number'));
  assertString(giscus.termPrefix, 'feedback.comments.giscus.termPrefix', { optional: true });
  assertBoolean(giscus.strict, 'feedback.comments.giscus.strict');
  assertBoolean(giscus.reactions, 'feedback.comments.giscus.reactions');
  assertOneOf(giscus.inputPosition, 'feedback.comments.giscus.inputPosition', ['top', 'bottom']);
  if (giscus.lang !== undefined && (typeof giscus.lang !== 'string' || !LANG_PATTERN.test(giscus.lang))) {
    fail('feedback.comments.giscus.lang must be a language code such as en or zh-CN');
  }
  if (giscus.theme !== undefined) {
    if (typeof giscus.theme === 'string') assertTheme(giscus.theme, 'feedback.comments.giscus.theme');
    else {
      assertObject(giscus.theme, 'feedback.comments.giscus.theme', ['light', 'dark']);
      assertTheme(giscus.theme.light, 'feedback.comments.giscus.theme.light');
      assertTheme(giscus.theme.dark, 'feedback.comments.giscus.theme.dark');
    }
  }
  return input as FeedbackInput;
}

/**
 * Check a page's `feedback` frontmatter and return it. A bad value is a page
 * error, so the message names the page: a page must never fall back to a thread
 * it did not ask for.
 */
export function validatePageFeedback(raw: unknown, page: string): PageFeedback | undefined {
  if (raw === undefined || raw === false) return raw;
  const where = `${page}: feedback`;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) fail(`${where} must be false or an object with comments`);
  assertObject(raw, where, ['comments']);
  const comments = raw.comments;
  if (comments === undefined || comments === false) return raw as PageFeedback;
  assertObject(comments, `${where}.comments`, PAGE_KEYS);
  assertString(comments.term, `${where}.comments.term`, { optional: true });
  if (comments.number !== undefined && !(Number.isInteger(comments.number) && (comments.number as number) > 0)) {
    fail(`${where}.comments.number must be a positive whole number`);
  }
  if (comments.term !== undefined && comments.number !== undefined) fail(`${where}.comments sets both term and number; keep one`);
  assertOneOf(comments.mapping, `${where}.comments.mapping`, GISCUS_MAPPINGS.filter((m) => m !== 'number'));
  if ((comments.term !== undefined || comments.number !== undefined) && comments.mapping !== undefined && comments.mapping !== 'specific') {
    fail(`${where}.comments.mapping must be specific (or unset) next to term or number`);
  }
  if (comments.repo !== undefined) assertRepo(comments.repo, `${where}.comments.repo`);
  for (const [a, b] of [['repo', 'repoId'], ['category', 'categoryId']] as const) {
    if ((comments[a] === undefined) !== (comments[b] === undefined)) fail(`${where}.comments sets ${a === 'repo' ? 'repo or repoId' : 'category or categoryId'} alone; set both`);
    if (comments[a] !== undefined) assertString(comments[a], `${where}.comments.${a}`);
    if (comments[b] !== undefined) assertString(comments[b], `${where}.comments.${b}`);
  }
  if (comments.repo !== undefined && comments.category === undefined) {
    fail(`${where}.comments points at another repository without its category; set category and categoryId too`);
  }
  return raw as PageFeedback;
}

/** The term `specific` maps a page to: the route slug, `/` for the root. */
export function pageSlug(entryId: string): string {
  return entryId === 'index' || entryId === '' ? '/' : entryId.replace(/\/index$/, '');
}

/**
 * The term giscus's `pathname` mapping gives a page: the path without its leading
 * slash or a file extension, `index` for the root (giscus `client.js`).
 */
export function pathnameTerm(pathname: string): string {
  return pathname.length < 2 ? 'index' : pathname.substring(1).replace(/\.\w+$/, '');
}

/** The thread or the thread search on GitHub, for the fallback link. */
export function fallbackUrl(giscus: Pick<GiscusClientConfig, 'repo' | 'mapping' | 'term'>): string {
  const base = `https://github.com/${giscus.repo}/discussions`;
  if (giscus.mapping === 'number' && giscus.term) return `${base}/${giscus.term}`;
  if (giscus.term) return `${base}?discussions_q=${encodeURIComponent(`in:title "${giscus.term}"`)}`;
  return base;
}

export interface PageCommentsRequest {
  /** The resolved site option, from `chromeOptions().feedback.comments`. */
  comments: CommentsInput | undefined;
  /** `repository.repo` when the site's repository is on GitHub. */
  repositoryRepo?: string;
  /** The docs entry id. */
  entryId: string;
  /** The page's `doc_status`; `undefined` only on Starlight's unparsed 404 page. */
  docStatus: string | undefined;
  /** Whether the shared draft predicate (`isDraftEntry`) holds for the page. */
  isDraft: boolean;
  /** The page's raw `feedback` frontmatter. */
  feedback: unknown;
  /** The page's raw `generated` frontmatter: an ownership stamp marks a generated page. */
  generated?: unknown;
  /** True on a route that is not a reader's page, such as a print document. */
  excludedRoute?: boolean;
  /** The page's URL path, base included, for the fallback link of the `pathname` mapping. */
  pathname?: string;
}

/**
 * The comments block for one page, or `undefined` when the page gets none.
 *
 * In order: the site has not turned comments on; the page is a draft, or has no
 * status (the 404 page), or is a print document; the page is generated (an
 * ownership stamp, as for the source link: a glossary or a Gherkin page, whose
 * text a reader's comment cannot change); the page's section is not listed; the
 * page opts out. A draft never gets comments, whatever its frontmatter says: a
 * draft may be built (`DK_PUBLISH_DRAFTS=on`) but it is not public.
 */
export function resolvePageComments(request: PageCommentsRequest): PageComments | undefined {
  const { comments, entryId } = request;
  if (comments === undefined) return undefined;
  if (request.docStatus === undefined || request.isDraft || request.excludedRoute) return undefined;
  if (isGeneratedStamp((request.generated as { by?: unknown } | null | undefined)?.by)) return undefined;
  const section = entryId.split('/')[0];
  if (comments.sections !== undefined && !comments.sections.includes(section)) return undefined;
  const page = validatePageFeedback(request.feedback, entryId);
  if (page === false || page?.comments === false) return undefined;
  const override = page?.comments || {};

  const site = comments.giscus;
  const repo = override.repo ?? site.repo ?? request.repositoryRepo;
  if (repo === undefined) return undefined;
  let mapping: GiscusMapping = override.mapping ?? site.mapping ?? 'specific';
  let term: string | undefined;
  if (override.number !== undefined) {
    mapping = 'number';
    term = String(override.number);
  } else if (override.term !== undefined) {
    mapping = 'specific';
    term = override.term;
  } else if (mapping === 'specific') {
    term = `${site.termPrefix ?? ''}${pageSlug(entryId)}`;
  }
  const theme = site.theme === undefined ? { light: 'light', dark: 'dark' } : typeof site.theme === 'string' ? { light: site.theme, dark: site.theme } : site.theme;
  const giscus: GiscusClientConfig = {
    repo,
    repoId: override.repoId ?? site.repoId,
    category: override.category ?? site.category,
    categoryId: override.categoryId ?? site.categoryId,
    mapping,
    ...(term === undefined ? {} : { term }),
    strict: site.strict ?? true,
    reactions: site.reactions ?? true,
    inputPosition: site.inputPosition ?? 'bottom',
    lang: site.lang ?? 'en',
    theme,
  };
  return {
    load: comments.load ?? 'click',
    giscus,
    fallbackUrl: fallbackUrl(
      mapping === 'pathname' && request.pathname !== undefined ? { ...giscus, term: pathnameTerm(request.pathname) } : giscus,
    ),
    labels: { ...DEFAULT_LABELS, ...comments.labels },
  };
}
