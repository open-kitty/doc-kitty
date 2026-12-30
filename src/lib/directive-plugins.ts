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
import type { AstroIntegration } from 'astro';
import type { Plugin } from 'unified';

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
  plugins.forEach((entry: unknown, i) => {
    const plugin: unknown = Array.isArray(entry) ? entry[0] : entry;
    if (typeof plugin !== 'function' || (Array.isArray(entry) && entry.length > 2)) {
      throw new Error(
        `[dk-config] ${OPTION}[${i}] must be a remark plugin function or [plugin, options]. Import the plugin; a module name is not accepted.`,
      );
    }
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
