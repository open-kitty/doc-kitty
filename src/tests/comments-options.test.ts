/**
 * Page comments (ADR-0094): the `feedback.comments` site option, the `feedback`
 * frontmatter key, and which page gets which giscus thread.
 */
import { describe, expect, it } from 'vitest';
import {
  fallbackUrl,
  pageSlug,
  pathnameTerm,
  resolvePageComments,
  validateFeedbackOptions,
  validatePageFeedback,
  type CommentsInput,
  type PageCommentsRequest,
} from '../lib/comments-options.js';

const GISCUS = { repo: 'example-org/example-docs', repoId: 'R_example', category: 'Page comments', categoryId: 'DIC_example' };
const COMMENTS: CommentsInput = { provider: 'giscus', giscus: GISCUS };
const { repo: _unused, ...GISCUS_NO_REPO } = GISCUS;
void _unused;
const request = (over: Partial<PageCommentsRequest> = {}): PageCommentsRequest => ({
  comments: COMMENTS,
  entryId: 'guides/getting-started',
  docStatus: 'active',
  isDraft: false,
  feedback: undefined,
  ...over,
});

describe('validateFeedbackOptions', () => {
  it('accepts no option, an empty one and a full giscus one', () => {
    expect(validateFeedbackOptions(undefined)).toBeUndefined();
    expect(validateFeedbackOptions({})).toEqual({});
    const full = {
      comments: {
        provider: 'giscus',
        load: 'visible',
        sections: ['plans', 'adr'],
        labels: { heading: 'Discussion' },
        giscus: { ...GISCUS, mapping: 'pathname', termPrefix: 'docs:', strict: false, reactions: false, inputPosition: 'top', lang: 'zh-CN', theme: { light: 'light', dark: 'https://example.test/giscus-dark.css' } },
      },
    };
    expect(validateFeedbackOptions(full)).toBe(full);
  });

  it('takes repository.repo as the default repo', () => {
    expect(() => validateFeedbackOptions({ comments: { provider: 'giscus', giscus: GISCUS_NO_REPO } }, 'owner/site')).not.toThrow();
    expect(() => validateFeedbackOptions({ comments: { provider: 'giscus', giscus: GISCUS_NO_REPO } })).toThrow(
      '[dk-config] feedback.comments.giscus.repo is required unless repository.provider is github',
    );
  });

  it.each([
    [{ comments: { provider: 'utterances', giscus: GISCUS } }, 'feedback.comments.provider must be giscus'],
    [{ comments: { provider: 'giscus', giscus: { ...GISCUS, repoId: '' } } }, 'feedback.comments.giscus.repoId must be a non-empty string'],
    [{ comments: { provider: 'giscus', giscus: { ...GISCUS, categoryId: undefined } } }, 'feedback.comments.giscus.categoryId must be a non-empty string'],
    [{ comments: { provider: 'giscus', giscus: { ...GISCUS, repo: 'no-slash' } } }, 'feedback.comments.giscus.repo must be owner/name'],
    [{ comments: { provider: 'giscus', giscus: { ...GISCUS, mapping: 'number' } } }, 'cannot be number: every page would share one thread'],
    [{ comments: { provider: 'giscus', giscus: { ...GISCUS, mapping: 'slug' } } }, 'feedback.comments.giscus.mapping must be one of specific, pathname, url, title, og:title'],
    [{ comments: { provider: 'giscus', giscus: { ...GISCUS, theme: 'http://insecure.test/t.css' } } }, 'feedback.comments.giscus.theme must be a giscus theme name'],
    [{ comments: { provider: 'giscus', giscus: { ...GISCUS, lang: 'english please' } } }, 'feedback.comments.giscus.lang must be a language code'],
    [{ comments: { provider: 'giscus', giscus: { ...GISCUS, repoid: 'R_x' } } }, 'unknown key "repoid" under feedback.comments.giscus'],
    [{ comments: { provider: 'giscus', giscus: GISCUS, load: 'eager' } }, 'feedback.comments.load must be one of click, visible'],
    [{ comments: { provider: 'giscus', giscus: GISCUS, sections: [] } }, 'feedback.comments.sections must be a non-empty list'],
    [{ comment: {} }, 'unknown key "comment" under feedback'],
  ])('refuses %j', (input, message) => {
    expect(() => validateFeedbackOptions(input)).toThrow(message);
  });
});

describe('validatePageFeedback', () => {
  it.each([undefined, false, { comments: false }, { comments: { term: 'old/slug' } }, { comments: { number: 79 } }])('accepts %j', (raw) => {
    expect(validatePageFeedback(raw, 'guides/a')).toEqual(raw);
  });

  it.each([
    [{ comments: { term: 'a', number: 1 } }, 'guides/a: feedback.comments sets both term and number'],
    [{ comments: { number: 0 } }, 'guides/a: feedback.comments.number must be a positive whole number'],
    [{ comments: { repo: 'o/r' } }, 'sets repo or repoId alone'],
    [{ comments: { repo: 'o/r', repoId: 'R_1' } }, 'points at another repository without its category'],
    [{ comments: { term: 'a', mapping: 'pathname' } }, 'mapping must be specific (or unset) next to term or number'],
    [{ comments: { thread: 3 } }, 'unknown key "thread" under guides/a: feedback.comments'],
    [true, 'guides/a: feedback must be false or an object with comments'],
  ])('refuses %j, naming the page', (raw, message) => {
    expect(() => validatePageFeedback(raw, 'guides/a')).toThrow(message);
  });
});

describe('resolvePageComments: which pages get comments', () => {
  it('gives nothing when the site has not turned comments on, whatever the page says', () => {
    expect(resolvePageComments(request({ comments: undefined }))).toBeUndefined();
    expect(resolvePageComments(request({ comments: undefined, feedback: { comments: { number: 4 } } }))).toBeUndefined();
  });

  it('never gives a draft comments, even when the page pins a thread', () => {
    expect(resolvePageComments(request({ docStatus: 'draft', isDraft: true }))).toBeUndefined();
    expect(resolvePageComments(request({ docStatus: 'draft', isDraft: true, feedback: { comments: { number: 4 } } }))).toBeUndefined();
  });

  it('gives nothing on the 404 page (no status) or a print document', () => {
    expect(resolvePageComments(request({ docStatus: undefined }))).toBeUndefined();
    expect(resolvePageComments(request({ excludedRoute: true }))).toBeUndefined();
  });

  it('gives deprecated and superseded pages comments: they are public', () => {
    expect(resolvePageComments(request({ docStatus: 'deprecated' }))).toBeDefined();
    expect(resolvePageComments(request({ docStatus: 'superseded' }))).toBeDefined();
  });

  it('keeps to the listed sections', () => {
    const comments = { ...COMMENTS, sections: ['plans'] };
    expect(resolvePageComments(request({ comments }))).toBeUndefined();
    expect(resolvePageComments(request({ comments, entryId: 'plans/roadmap' }))).toBeDefined();
  });

  it('never gives a generated page comments, even when it pins a thread', () => {
    expect(resolvePageComments(request({ generated: { by: 'doc-kitty-glossary/0.0.0', at: '2026-10-31T00:00:00Z' } }))).toBeUndefined();
    expect(resolvePageComments(request({ generated: { by: 'doc-kitty-gherkin/1.2.0' }, feedback: { comments: { number: 4 } } }))).toBeUndefined();
    // The scaffold stamp records provenance only: the page is the author's, as for the source link.
    expect(resolvePageComments(request({ generated: { by: 'doc-kitty-scaffold/1.0.0' } }))).toBeDefined();
  });

  it('lets a page opt out', () => {
    expect(resolvePageComments(request({ feedback: false }))).toBeUndefined();
    expect(resolvePageComments(request({ feedback: { comments: false } }))).toBeUndefined();
  });
});

describe('resolvePageComments: which thread a page maps to', () => {
  it('maps to the page slug by default, strict, with the default theme pair', () => {
    expect(resolvePageComments(request())).toEqual({
      load: 'click',
      giscus: {
        ...GISCUS,
        mapping: 'specific',
        term: 'guides/getting-started',
        strict: true,
        reactions: true,
        inputPosition: 'bottom',
        lang: 'en',
        theme: { light: 'light', dark: 'dark' },
      },
      fallbackUrl: 'https://github.com/example-org/example-docs/discussions?discussions_q=in%3Atitle%20%22guides%2Fgetting-started%22',
      labels: { heading: 'Comments', load: 'Load comments', fallback: 'Discuss on GitHub' },
    });
  });

  it('puts the site term prefix before the slug, so sites sharing a category never share a thread', () => {
    const comments = { ...COMMENTS, giscus: { ...GISCUS, termPrefix: 'doc-kitty:' } };
    expect(resolvePageComments(request({ comments }))?.giscus.term).toBe('doc-kitty:guides/getting-started');
    expect(resolvePageComments(request({ comments, entryId: 'index' }))?.giscus.term).toBe('doc-kitty:/');
  });

  it('keeps a moved page on its thread with a pinned term (no prefix added) or number', () => {
    const comments = { ...COMMENTS, giscus: { ...GISCUS, termPrefix: 'doc-kitty:' } };
    expect(resolvePageComments(request({ comments, feedback: { comments: { term: 'doc-kitty:guides/old-name' } } }))?.giscus).toMatchObject({
      mapping: 'specific',
      term: 'doc-kitty:guides/old-name',
    });
    const pinned = resolvePageComments(request({ comments, feedback: { comments: { number: 79 } } }));
    expect(pinned?.giscus).toMatchObject({ mapping: 'number', term: '79' });
    expect(pinned?.fallbackUrl).toBe('https://github.com/example-org/example-docs/discussions/79');
  });

  it('leaves the term to giscus for the other mappings', () => {
    const comments = { ...COMMENTS, giscus: { ...GISCUS, mapping: 'pathname' as const } };
    const resolved = resolvePageComments(request({ comments }));
    expect(resolved?.giscus.mapping).toBe('pathname');
    expect(resolved?.giscus.term).toBeUndefined();
    expect(resolved?.fallbackUrl).toBe('https://github.com/example-org/example-docs/discussions');
  });

  it('searches for the pathname term giscus will use, when the page path is known', () => {
    const comments = { ...COMMENTS, giscus: { ...GISCUS, mapping: 'pathname' as const } };
    const resolved = resolvePageComments(request({ comments, pathname: '/doc-kitty/guides/getting-started/' }));
    expect(resolved?.giscus.term).toBeUndefined();
    expect(resolved?.fallbackUrl).toBe(
      'https://github.com/example-org/example-docs/discussions?discussions_q=in%3Atitle%20%22doc-kitty%2Fguides%2Fgetting-started%2F%22',
    );
    expect(pathnameTerm('/')).toBe('index');
    expect(pathnameTerm('/a/b.html')).toBe('a/b');
  });

  it('points a page at another repository and category', () => {
    const feedback = { comments: { repo: 'other/packs', repoId: 'R_other', category: 'Packs', categoryId: 'DIC_other' } };
    expect(resolvePageComments(request({ feedback }))?.giscus).toMatchObject({ repo: 'other/packs', repoId: 'R_other', category: 'Packs', categoryId: 'DIC_other' });
  });

  it('defaults the repo to repository.repo and takes one theme for both modes', () => {
    const comments = { provider: 'giscus' as const, giscus: { ...GISCUS_NO_REPO, theme: 'preferred_color_scheme' } };
    expect(resolvePageComments(request({ comments, repositoryRepo: 'owner/site' }))?.giscus).toMatchObject({
      repo: 'owner/site',
      theme: { light: 'preferred_color_scheme', dark: 'preferred_color_scheme' },
    });
  });
});

describe('pageSlug and fallbackUrl', () => {
  it('maps the root and index entries', () => {
    expect(pageSlug('index')).toBe('/');
    expect(pageSlug('guides')).toBe('guides');
    expect(pageSlug('guides/index')).toBe('guides');
  });

  it('links to the discussions when giscus computes the term', () => {
    expect(fallbackUrl({ repo: 'o/r', mapping: 'title' })).toBe('https://github.com/o/r/discussions');
  });
});
