/**
 * Page comments in real builds (ADR-0094), on the chrome fixture.
 *
 *  - Off by default: a site that does not set `feedback.comments` carries no comments
 *    markup, no loader and no reference to giscus.app, in any page, script or sheet.
 *  - On from the site config alone: every published page gets the block, with its own
 *    thread term; a draft, a generated page, the 404 page and a page that opts out
 *    get none; a page that pins its thread keeps it.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildChromeFixture } from './fixtures/chrome/harness.mjs';

const BUILD_TIMEOUT = 240_000;
const GISCUS = { repo: 'example-org/example-docs', repoId: 'R_placeholder', category: 'Page comments', categoryId: 'DIC_placeholder' };
const FEEDBACK = { comments: { provider: 'giscus', giscus: { ...GISCUS, termPrefix: 'fixture:' } } };

const OPTED_OUT = `---
title: Opted out
description: A page that opts out of comments.
doc_status: active
updated: 2026-12-27T00:00:00Z
kind: Reference
feedback: false
---

No comments here.
`;
const PINNED = `---
title: Moved page
description: A page that keeps the thread it had before it moved.
doc_status: active
updated: 2026-12-27T00:00:00Z
kind: Reference
feedback:
  comments:
    number: 79
---

This page moved; its discussion did not.
`;
const FILES = { 'docs/reference/opted-out.md': OPTED_OUT, 'docs/reference/moved.md': PINNED };

function built(request: Parameters<typeof buildChromeFixture>[0] = {}): string {
  const build = buildChromeFixture(request);
  expect(build.status, build.output).toBe(0);
  return build.dist;
}

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesUnder(path.join(dir, entry.name)).map((file) => path.join(entry.name, file)) : [entry.name],
  );
}

const read = (dist: string, rel: string) => readFileSync(path.join(dist, rel), 'utf8');
const block = (html: string) => /<dk-page-comments[\s\S]*?<\/dk-page-comments>/.exec(html)?.[0];
const giscusOf = (html: string) => {
  const raw = /data-giscus="([^"]*)"/.exec(html)?.[1];
  return raw === undefined ? undefined : (JSON.parse(raw.replaceAll('&quot;', '"').replaceAll('&amp;', '&')) as Record<string, unknown>);
};

describe('page comments: off by default', () => {
  it(
    'leaves no trace of comments or giscus in any built file',
    () => {
      const dist = built();
      const hits = filesUnder(dist)
        .filter((file) => /\.(html|js|mjs|css)$/.test(file))
        .filter((file) => /giscus|dk-page-comments|dk-comments/.test(read(dist, file)));
      expect(hits).toEqual([]);
    },
    BUILD_TIMEOUT,
  );
});

describe('page comments: on from the site config alone', () => {
  it(
    'gives each published page its own thread, and drafts, generated pages, the 404 page and opted-out pages none',
    () => {
      const dist = built({ options: { feedback: FEEDBACK }, files: FILES });

      const page = read(dist, 'guides/getting-started/index.html');
      expect(block(page)).toContain('Load comments');
      expect(block(page)).toContain('Comments are public.');
      // Everything giscus.app receives, as its client.js sends it, and the session it keeps.
      expect(block(page)).toContain('your IP address and browser details, and this page&#39;s address, description and thread title');
      expect(block(page)).toContain('keeps your session in this site&#39;s local storage');
      expect(giscusOf(page)).toMatchObject({ ...GISCUS, mapping: 'specific', term: 'fixture:guides/getting-started', strict: true });
      expect(page).toContain(
        'href="https://github.com/example-org/example-docs/discussions?discussions_q=in%3Atitle%20%22fixture%3Aguides%2Fgetting-started%22"',
      );
      // The block comes before Starlight's article footer.
      expect(page.indexOf('<dk-page-comments')).toBeLessThan(page.indexOf('<footer class="sl-flex'));
      // Nothing on the page fetches giscus.app: the loader adds client.js only on demand.
      expect(page).not.toMatch(/<script[^>]+src="https:\/\/giscus\.app/);
      expect(page).not.toMatch(/<iframe/);

      expect(giscusOf(read(dist, 'index.html'))?.term).toBe('fixture:/');
      expect(giscusOf(read(dist, 'guides/index.html'))?.term).toBe('fixture:guides');

      const moved = read(dist, 'reference/moved/index.html');
      expect(giscusOf(moved)).toMatchObject({ mapping: 'number', term: '79' });
      expect(moved).toContain('href="https://github.com/example-org/example-docs/discussions/79"');

      expect(block(read(dist, 'adr/template/index.html'))).toBeUndefined();
      expect(block(read(dist, '404.html'))).toBeUndefined();
      expect(block(read(dist, 'reference/opted-out/index.html'))).toBeUndefined();
      // A generated page (a glossary, a reference page) gets none: issue #319.
      expect(block(read(dist, 'reference/generated-page/index.html'))).toBeUndefined();
    },
    BUILD_TIMEOUT,
  );

  it(
    'keeps to the listed sections, and uses the labels the site sets',
    () => {
      const dist = built({
        options: { feedback: { comments: { ...FEEDBACK.comments, sections: ['reference'], labels: { heading: 'Discussion', disclosure: 'Hosted by giscus.app and GitHub.' } } } },
        files: FILES,
      });
      expect(block(read(dist, 'guides/getting-started/index.html'))).toBeUndefined();
      const reference = block(read(dist, 'reference/moved/index.html')) ?? '';
      expect(reference).toContain('Discussion');
      // The site's disclosure text comes first; it adds to the third-party facts and cannot drop them.
      expect(reference).toContain('Hosted by giscus.app and GitHub.');
      expect(reference.indexOf('Hosted by giscus.app and GitHub.')).toBeLessThan(reference.indexOf('Comments are public.'));
      expect(reference).toContain('giscus.app and GitHub, which receive');
      expect(reference).toContain('href="https://github.com/giscus/giscus/blob/main/PRIVACY-POLICY.md"');
      expect(reference).toContain('href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"');
      expect(reference).toContain('Nothing is loaded until you choose to.');
    },
    BUILD_TIMEOUT,
  );

  it('refuses a page whose feedback frontmatter is malformed, naming it', () => {
    const build = buildChromeFixture({
      options: { feedback: FEEDBACK },
      files: { 'docs/reference/bad.md': PINNED.replace('number: 79', 'number: 79\n    term: also') },
    });
    expect(build.status).not.toBe(0);
    expect(build.output).toContain('reference/bad: feedback.comments sets both term and number');
  }, BUILD_TIMEOUT);
});
