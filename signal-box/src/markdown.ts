/**
 * Markdown -> HTML for message bodies, which are untrusted input.
 *  - raw HTML is never passed through (markdown-it `html: false` escapes it);
 *  - link targets are limited to http, https and mailto;
 *  - images are not rendered (no remote fetches from the reader's browser);
 *  - every link gets rel="noopener nofollow ugc".
 * The page's Content-Security-Policy is the second line of defence.
 */
import MarkdownIt from 'markdown-it';

const SAFE_URL = /^(https?:|mailto:)/i;

const md = new MarkdownIt({ html: false, linkify: true, typographer: false, breaks: false });
md.disable(['image']);
md.validateLink = (url: string) => SAFE_URL.test(url.trim());

const defaultLinkOpen =
  md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  tokens[idx]!.attrSet('rel', 'noopener nofollow ugc');
  return defaultLinkOpen(tokens, idx, options, env, self);
};

export function renderMarkdown(source: string): string {
  return md.render(source);
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESCAPES[c]!);
}
