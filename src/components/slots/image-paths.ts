/**
 * Path math for resolving a frontmatter image reference against the docs tree's
 * image table, kept free of any Astro/Vite imports so it stays unit-testable and
 * lint-clean under `eslint src/**\/*.ts`.
 *
 * A `hero_image.src`, `social_thumb`, Persona avatar or `title_backdrop.src` value
 * is authored RELATIVE to its page (e.g. `./assets/overview-hero.png` on
 * `architecture/overview.md`). The table (`virtual:doc-kitty/doc-images`, #561) is
 * keyed by paths below the site's `docsDir`, whatever folder that is, and
 * `entry.filePath` names the page relative to the Astro root, `docsDir` included.
 * This module maps the former onto the table's keys, and also recognises values
 * that are already an absolute or remote URL (a bare-string `social_thumb` pointing
 * at a `public/` asset or an external host), which must be used verbatim rather
 * than optimized.
 */
import { posix } from 'node:path';

/** True when `src` is an external URL or a site-absolute (`public/`) path. */
export function isAbsoluteOrRemote(src: string): boolean {
  return /^(https?:)?\/\//.test(src) || src.startsWith('/') || src.startsWith('data:');
}

const toPosix = (p: string): string => p.replace(/\\/g, '/');

/**
 * The page's path below `docsDir`, from `entry.filePath` (relative to the Astro
 * root). `docsDir` is the docs folder relative to the same root (`''` when they
 * coincide, `../docs` outside it). `null` when the page is not below it.
 */
export function pagePathInDocs(filePath: string, docsDir: string): string | null {
  const rel = posix.relative(posix.normalize(toPosix(docsDir) || '.'), posix.normalize(toPosix(filePath)));
  return rel === '' || rel.startsWith('../') || rel === '..' || posix.isAbsolute(rel) ? null : rel;
}

/**
 * Resolve a page-relative image `src` to its key in the docs image table: the
 * page's own folder joined with `src`, below `docsDir`. `null` when `src` is
 * absolute or remote, when the page path is unknown or outside `docsDir`, or when
 * `src` climbs out of the docs tree.
 */
export function resolveDocImageKey(src: string, filePath: string | undefined, docsDir: string): string | null {
  if (!filePath || isAbsoluteOrRemote(src)) return null;
  const page = pagePathInDocs(filePath, docsDir);
  if (page === null) return null;
  const key = posix.normalize(posix.join(posix.dirname(page), toPosix(src)));
  return key === '.' || key.startsWith('../') || key === '..' ? null : key;
}

/** What a lookup found: an image to optimise, a URL to use as is, or nothing. */
export type DocImageLookup<T> =
  | { image: T }
  | { verbatim: string }
  | { missing: string };

/**
 * Look a frontmatter image up in the docs image table. An absolute or remote
 * `src` is `verbatim`; a local one is the table's `image`, or `missing` with the
 * path it was looked for under.
 */
export function lookupDocImage<T>(
  src: string,
  filePath: string | undefined,
  docsDir: string,
  table: Readonly<Record<string, T>>,
): DocImageLookup<T> {
  if (isAbsoluteOrRemote(src)) return { verbatim: src };
  const key = resolveDocImageKey(src, filePath, docsDir);
  const image = key === null ? undefined : table[key];
  if (image !== undefined) return { image };
  const where = key === null ? src : docsDir === '' ? key : `${docsDir}/${key}`;
  return { missing: where };
}

const warned = new Set<string>();

/**
 * Warn once that a page's image was not found. The head and the body of a page
 * both look its hero up, so the same miss would otherwise be logged twice.
 */
export function warnMissingImage(
  page: string | undefined,
  field: string,
  where: string,
  log: (message: string) => void = console.warn,
): void {
  const message = `[dk:image] ${page ?? 'a page'}: ${field} ${where} was not found, so it is not shown`;
  if (warned.has(message)) return;
  warned.add(message);
  log(message);
}

/** The shape of an image the share slot picks between (an `ImageMetadata` subset). */
export interface ShareImageLike {
  src: string;
  format: string;
}

/**
 * Pick the share image to emit (#180). Slack, WhatsApp, LinkedIn, Facebook and X
 * show no SVG card, so an SVG falls back, never failing the build: a page's SVG to
 * the site default, and an SVG site default (a theme's `assets.socialImage`) to the
 * toolkit's raster default. A fallback takes the site title as its alt and
 * returns the warning the caller logs.
 */
export function pickShareImage<T extends ShareImageLike>(args: {
  image: T;
  alt: string;
  siteDefault: T;
  toolkitDefault: T;
  siteTitle?: string;
  page?: string;
}): { image: T; alt: string; warning?: string } {
  const { image, alt, siteDefault, toolkitDefault, siteTitle, page } = args;
  if (image.format !== 'svg') return { image, alt };
  const fallbackAlt = siteTitle ?? alt;
  if (image !== siteDefault && siteDefault.format !== 'svg') {
    return {
      image: siteDefault,
      alt: fallbackAlt,
      warning:
        `[dk:head] ${page ?? 'a page'}: share image ${image.src} is an SVG, which share ` +
        `cards cannot show; using the site-default share image instead`,
    };
  }
  return {
    image: toolkitDefault,
    alt: fallbackAlt,
    warning:
      `[dk:head] share image ${image.src} is an SVG, which share cards cannot show; using ` +
      `the toolkit default. Set the theme's assets.socialImage to a PNG or JPEG (1200x630).`,
  };
}
