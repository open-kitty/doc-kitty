/**
 * The page comments loader (ADR-0094), bundled only on a site that sets
 * `feedback.comments` (the PageComments slot imports it).
 *
 * `<dk-page-comments>` holds the resolved giscus settings in `data-giscus`. Nothing
 * is requested from giscus.app until `load()` runs, and it runs only:
 *   - when the reader presses "Load comments";
 *   - with `data-load="visible"`, when the block comes into view;
 *   - when the page is the return from a giscus sign-in (`?giscus=` in the URL):
 *     the reader started that sign-in from the widget, so they already chose to load it.
 *
 * `load()` adds giscus's own `client.js`, which puts the iframe in the frame
 * element. The widget follows the site's light and dark modes: the theme it starts
 * with comes from `<html data-theme>`, and a later toggle is sent to the iframe
 * with the `setConfig` message giscus documents. With `emitMetadata` on, giscus
 * names the thread, and the "Discuss on GitHub" link is pointed at it.
 */

const GISCUS_ORIGIN = 'https://giscus.app';

interface GiscusClientConfig {
  repo: string;
  repoId: string;
  category: string;
  categoryId: string;
  mapping: string;
  term?: string;
  strict: boolean;
  reactions: boolean;
  inputPosition: 'top' | 'bottom';
  lang: string;
  theme: { light: string; dark: string };
}

function siteMode(): 'light' | 'dark' {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

class DkPageComments extends HTMLElement {
  #loaded = false;
  #ready = false;
  #observer: IntersectionObserver | undefined;
  #themeObserver: MutationObserver | undefined;
  #onMessage = (event: MessageEvent): void => this.#message(event);

  get config(): GiscusClientConfig {
    return JSON.parse(this.dataset.giscus ?? '{}') as GiscusClientConfig;
  }

  connectedCallback(): void {
    const button = this.querySelector<HTMLButtonElement>('[data-dk-comments-load]');
    if (button) {
      button.hidden = false;
      button.addEventListener('click', () => this.load({ focus: true }));
    }
    if (new URLSearchParams(location.search).has('giscus')) {
      this.load({ focus: false });
      return;
    }
    if (this.dataset.load === 'visible' && 'IntersectionObserver' in window) {
      this.#observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) this.load({ focus: false });
        },
        { rootMargin: '200px 0px' },
      );
      this.#observer.observe(this);
    }
  }

  disconnectedCallback(): void {
    this.#observer?.disconnect();
    this.#themeObserver?.disconnect();
    window.removeEventListener('message', this.#onMessage);
  }

  /** Add giscus's client, once. */
  load({ focus }: { focus: boolean }): void {
    if (this.#loaded) return;
    this.#loaded = true;
    this.#observer?.disconnect();
    const config = this.config;
    const frame = this.querySelector<HTMLElement>('[data-dk-comments-frame]');
    if (!frame) return;
    const script = document.createElement('script');
    const attributes: Record<string, string | undefined> = {
      'data-repo': config.repo,
      'data-repo-id': config.repoId,
      'data-category': config.category,
      'data-category-id': config.categoryId,
      'data-mapping': config.mapping,
      'data-term': config.term,
      'data-strict': config.strict ? '1' : '0',
      'data-reactions-enabled': config.reactions ? '1' : '0',
      'data-emit-metadata': '1',
      'data-input-position': config.inputPosition,
      'data-theme': config.theme[siteMode()],
      'data-lang': config.lang,
      crossorigin: 'anonymous',
    };
    for (const [name, value] of Object.entries(attributes)) if (value !== undefined) script.setAttribute(name, value);
    script.src = `${GISCUS_ORIGIN}/client.js`;
    script.async = true;
    script.addEventListener('error', () => this.#status('The comments could not be loaded. Use the GitHub link instead.'));
    window.addEventListener('message', this.#onMessage);
    this.#themeObserver = new MutationObserver(() => this.#sendTheme());
    this.#themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const button = this.querySelector<HTMLButtonElement>('[data-dk-comments-load]');
    // Moving focus before the button goes keeps a keyboard reader in the block.
    if (focus) frame.focus();
    button?.remove();
    this.#status('Loading comments from giscus.app…');
    frame.setAttribute('aria-busy', 'true');
    frame.append(script);
  }

  #status(text: string): void {
    const status = this.querySelector<HTMLElement>('[data-dk-comments-status]');
    if (status) status.textContent = text;
  }

  #iframe(): HTMLIFrameElement | null {
    return this.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
  }

  #sendTheme(): void {
    const theme = this.config.theme[siteMode()];
    this.#iframe()?.contentWindow?.postMessage({ giscus: { setConfig: { theme } } }, GISCUS_ORIGIN);
  }

  #message(event: MessageEvent): void {
    if (event.origin !== GISCUS_ORIGIN) return;
    const data = (event.data as { giscus?: { discussion?: { url?: unknown }; error?: unknown } } | null)?.giscus;
    if (!data) return;
    const frame = this.querySelector<HTMLElement>('[data-dk-comments-frame]');
    frame?.removeAttribute('aria-busy');
    this.#status('');
    // The site's mode may have changed while the widget started.
    if (!this.#ready) {
      this.#ready = true;
      this.#sendTheme();
    }
    const url = data.discussion?.url;
    const thread = `https://github.com/${this.config.repo}/discussions/`.toLowerCase();
    if (typeof url === 'string' && url.toLowerCase().startsWith(thread)) {
      this.querySelector<HTMLAnchorElement>('[data-dk-comments-fallback]')?.setAttribute('href', url);
    }
  }
}

if (!customElements.get('dk-page-comments')) customElements.define('dk-page-comments', DkPageComments);
