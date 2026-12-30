/**
 * An adopter's own directive plugins (`markdown.directivePlugins`, #577, ADR-0101).
 *
 * The position is public contract: after `remark-directive` and Markua's normalise,
 * footnotes and attributes passes, and before Markua's callouts, the glossary and
 * Starlight's asides. `markuaIntegration` places them when Markua is on, and
 * {@link directivePluginsIntegration} when it is off.
 *
 * The build and the glossary's used-terms list (`OnThisPage.astro`) must run the same
 * plugins. That list is made in Astro's prerender bundle, a second module instance in
 * the same process, and a function does not fit in an env handoff. So the plugins
 * travel on a `Symbol.for` channel on `globalThis`, as the shaping warnings do
 * (`build-state.ts`).
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import type { AstroIntegration } from 'astro';
import type { Plugin, Processor } from 'unified';

/* eslint-disable @typescript-eslint/no-explicit-any -- a plugin's options and tree are its author's types. */
/** A remark plugin, or `[plugin, options]`. A module name is not accepted. */
export type DirectivePlugin = Plugin<any[], any> | [plugin: Plugin<any[], any>, options?: any];
/* eslint-enable @typescript-eslint/no-explicit-any */

/** DocKitty's own Markdown options. Starlight's are under `starlight.markdown`. */
export interface DocKittyMarkdownOptions {
  directivePlugins?: DirectivePlugin[];
}

const OPTION = 'markdown.directivePlugins';

/** Validate the `markdown` option and return its plugins; `[]` when there are none. */
export function resolveDirectivePlugins(markdown: DocKittyMarkdownOptions | undefined): DirectivePlugin[] {
  if (markdown === undefined) return [];
  if (typeof markdown !== 'object' || markdown === null || Array.isArray(markdown)) {
    throw new Error('[dk-config] markdown must be an object, such as { directivePlugins: [myPlugin] }.');
  }
  for (const key of Object.keys(markdown)) {
    if (key !== 'directivePlugins') {
      throw new Error(
        `[dk-config] unknown key "${key}" under markdown; the only key is directivePlugins. Starlight's Markdown options go under starlight.markdown.`,
      );
    }
  }
  const plugins: unknown = markdown.directivePlugins;
  if (plugins === undefined) return [];
  if (!Array.isArray(plugins)) throw new Error(`[dk-config] ${OPTION} must be an array of remark plugins.`);
  const seen = new Set<unknown>();
  plugins.forEach((entry: unknown, i) => {
    const plugin: unknown = Array.isArray(entry) ? entry[0] : entry;
    if (typeof plugin !== 'function' || (Array.isArray(entry) && entry.length > 2)) {
      throw new Error(
        `[dk-config] ${OPTION}[${i}] must be a remark plugin function or [plugin, options]. Import the plugin; a module name is not accepted.`,
      );
    }
    // unified would run it once, with the two entries' options merged.
    if (seen.has(plugin)) throw new Error(`[dk-config] ${OPTION}[${i}] is listed twice. List a plugin once, with all its options.`);
    seen.add(plugin);
  });
  return [...(plugins as DirectivePlugin[])];
}

const CHANNEL = Symbol.for('doc-kitty.directive-plugins');
type Channel = Record<symbol, readonly DirectivePlugin[] | undefined>;

/** Publish this config's plugins. Always called, so a later config starts clean. */
export function publishDirectivePlugins(plugins: readonly DirectivePlugin[]): void {
  (globalThis as unknown as Channel)[CHANNEL] = plugins;
}

/** The plugins the current config registered, in either module graph. */
export function publishedDirectivePlugins(): readonly DirectivePlugin[] {
  return (globalThis as unknown as Channel)[CHANNEL] ?? [];
}

/**
 * Parse and transform a page's body as the build did, for the glossary's used-terms list.
 * With site plugins, the file they get carries what the build gave them: the page's path
 * and its frontmatter as written, not the schema's output, which drops undeclared fields.
 */
export function replayPage(processor: Processor, body: string, filePath: string | undefined, plugins: readonly DirectivePlugin[]) {
  const tree = processor.parse(body);
  if (plugins.length === 0) return processor.runSync(tree);
  const abs = filePath === undefined ? undefined : path.resolve(filePath);
  const frontmatter = abs !== undefined && existsSync(abs) ? parseFrontmatter(readFileSync(abs, 'utf8')).frontmatter : {};
  try {
    return processor.runSync(tree, { ...(abs === undefined ? {} : { path: abs }), value: body, data: { astro: { frontmatter } } });
  } catch (cause) {
    throw new Error(
      `[dk-config] a ${OPTION} plugin failed on ${filePath ?? 'a page'} while the glossary terms it uses were listed: ${cause instanceof Error ? cause.message : String(cause)}. Plugins must be synchronous and give the same result each time.`,
      { cause },
    );
  }
}

/** Registers the plugins on a site without Markua, right after the directive owner. */
export function directivePluginsIntegration(plugins: DirectivePlugin[]): AstroIntegration {
  return {
    name: 'doc-kitty:directive-plugins',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => {
        updateConfig({ markdown: { remarkPlugins: plugins } });
      },
    },
  };
}
