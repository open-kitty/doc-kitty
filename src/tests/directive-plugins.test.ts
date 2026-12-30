/**
 * `markdown.directivePlugins` (#577, ADR-0101): where a site's own directive plugins
 * run, how one claims a block, and that the glossary's re-derive replays them.
 */
import { describe, expect, it, vi } from 'vitest';
import remarkDirective from 'remark-directive';
import { createPageProcessor } from '../lib/glossary/page-processor.js';
import { publishedDirectivePlugins, replayPage, type DirectivePlugin } from '../lib/directive-plugins.js';
import markuaAttributes from '../lib/remark/markua-attributes.js';
import markuaCallouts from '../lib/remark/markua-callouts.js';
import { enumerateDocKittyRemarkStack } from './helpers/remark-stack.js';

vi.mock('@astrojs/starlight', () => ({ default: () => ({ name: '@astrojs/starlight', hooks: {} }) }));

const { defineDocKittyIntegrations } = await import('../lib/config.js');

type Node = { type: string; name?: string; data?: Record<string, unknown>; children?: Node[] };

/** Claims every `:::recipe`, whatever its depth. */
const recipe = () => (tree: Node) => {
  const walk = (node: Node): void => {
    if (node.type === 'containerDirective' && node.name === 'recipe') node.data = { hName: 'section' };
    node.children?.forEach(walk);
  };
  walk(tree);
};

const stages = (options: object) =>
  enumerateDocKittyRemarkStack(defineDocKittyIntegrations({ title: 'Docs', ...options }) as unknown[]).stages.map((s) => s.plugin);
const run = (markdown: string, opts: Parameters<typeof createPageProcessor>[0]) => {
  const p = createPageProcessor(opts);
  return p.runSync(p.parse(markdown)) as unknown as Node;
};

describe('the plugin position', () => {
  it('with Markua: one directive owner, then the plugins right between the attributes and the callouts', () => {
    const list = stages({ markua: true, markdown: { directivePlugins: [recipe] } });
    expect(list.filter((p) => p === remarkDirective)).toHaveLength(1);
    const at = list.indexOf(recipe);
    expect([list[at - 1], list[at + 1]]).toEqual([markuaAttributes, markuaCallouts]);
  });

  it('without Markua or a glossary: registers the directive owner itself, once, directly before the plugins', () => {
    const list = stages({ markdown: { directivePlugins: [[recipe, {}]] } });
    expect(list.filter((p) => p === remarkDirective)).toHaveLength(1);
    expect(list[list.indexOf(recipe) - 1]).toBe(remarkDirective);
  });

  it.each([{ markua: true }, { markua: false }])('an empty list registers what no option does (%o)', (base) => {
    expect(stages({ ...base, markdown: { directivePlugins: [] } })).toEqual(stages(base));
  });

  it('does not leak into the next config', () => {
    defineDocKittyIntegrations({ title: 'Docs', markdown: { directivePlugins: [recipe] } });
    expect(publishedDirectivePlugins()).toEqual([recipe]);
    defineDocKittyIntegrations({ title: 'Docs' });
    expect(publishedDirectivePlugins()).toEqual([]);
  });
});

describe('claiming a directive', () => {
  const markdown = ':::recipe\nMix.\n:::\n\n:::unknown\nText.\n:::\n';
  const directivePlugins: DirectivePlugin[] = [recipe];

  it('keeps the claimed block and still makes an unclaimed one a generic callout', () => {
    const [claimed, unclaimed] = run(markdown, { markua: true, directivePlugins }).children!;
    expect(claimed).toMatchObject({ name: 'recipe', data: { hName: 'section' } });
    expect(unclaimed).toMatchObject({ data: { hName: 'aside', hProperties: { className: ['dk-callout', 'dk-callout--generic'] } } });
  });

  it('still maps a callout inside a claimed block', () => {
    const [claimed] = run('::::recipe\n:::discussion\nWhy?\n:::\n::::\n', { markua: true, directivePlugins }).children!;
    expect(claimed.data).toEqual({ hName: 'section' });
    expect(claimed.children![0]).toMatchObject({ data: { hName: 'aside' } });
  });

  it.each(['focus', '"focus"'])('sees a class Markua does not know on `{blurb, class: %s}`, and unclaimed it is still a generic callout', (value) => {
    const blurb = `{blurb, class: ${value}}\nLook.\n{/blurb}\n`;
    const focus = () => (tree: Node) => {
      for (const node of tree.children!) {
        if ((node as { attributes?: { class?: string } }).attributes?.class === 'focus') node.data = { hName: 'section' };
      }
    };
    expect(run(blurb, { markua: true, directivePlugins: [focus] }).children![0].data).toEqual({ hName: 'section' });
    expect(run(blurb, { markua: true }).children![0]).toMatchObject({
      data: { hName: 'aside', hProperties: { className: ['dk-callout', 'dk-callout--generic'] } },
    });
  });

  it('runs on a site without Markua too', () => {
    const [claimed, unclaimed] = run(markdown, { directivePlugins }).children!;
    expect(claimed.data).toEqual({ hName: 'section' });
    expect(unclaimed).toMatchObject({ type: 'containerDirective', name: 'unknown' });
  });
});

it('an asynchronous plugin fails the replay with an error that names the option and the page', () => {
  const later = () => async () => {};
  const p = createPageProcessor({ directivePlugins: [later] });
  expect(() => replayPage(p as never, 'Text.', 'docs/guides/a.md', [later])).toThrow(
    /markdown\.directivePlugins plugin failed on docs\/guides\/a\.md.*must be synchronous/,
  );
});

describe('validation', () => {
  it.each([
    [{ directivePlugins: ['remark-recipe'] }, /directivePlugins\[0\].*a module name is not accepted/],
    [{ directivePlugins: recipe }, /must be an array/],
    [{ directivePlugins: [recipe, [recipe, {}]] }, /directivePlugins\[1\] is listed twice/],
    [{ directivePlugin: [recipe] }, /unknown key "directivePlugin" under markdown/],
    [{ headingLinks: true }, /starlight\.markdown/],
    [null, /markdown must be an object/],
  ])('refuses %o', (markdown, message) => {
    expect(() => defineDocKittyIntegrations({ title: 'Docs', markdown: markdown as never })).toThrow(message);
  });
});
