// Page comments in a browser (ADR-0094), on the themed chrome fixture dist, which turns
// them on with placeholder giscus values (CHROME_DISTS in the chrome harness). Runs in
// the `title-as-index-light` project only (playwright.config.ts).
//
// giscus.app is never reached: every request to it is answered here by a stand-in
// for its `client.js` and its widget, and counted. The stand-in does what the real
// client does at the boundary this suite checks: it reads the script's `data-*`
// attributes, puts an iframe from https://giscus.app in the `.giscus` element, posts
// the thread's metadata to the page, and applies a `setConfig` theme message.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { WCAG_TAGS } from './routes';
import { gotoInMode } from './mode';

const PAGE = '/doc-kitty/guides/getting-started/';
const DRAFT = '/doc-kitty/adr/template/';
const THREAD = 'https://github.com/example-org/example-docs/discussions/12';

const CLIENT_JS = `
(() => {
  const script = document.currentScript;
  const params = new URLSearchParams();
  for (const { name, value } of script.attributes) if (name.startsWith('data-')) params.set(name.slice(5), value);
  const iframe = document.createElement('iframe');
  iframe.className = 'giscus-frame';
  iframe.title = 'Comments';
  iframe.src = 'https://giscus.app/widget?' + params.toString();
  (document.querySelector('.giscus') ?? script.parentElement).append(iframe);
})();
`;
const WIDGET = `<!doctype html><html lang="en"><title>giscus stand-in</title><body>
<p>theme: <span id="theme"></span></p>
<script>
  const params = new URLSearchParams(location.search);
  document.getElementById('theme').textContent = params.get('theme');
  window.addEventListener('message', (event) => {
    const theme = event.data && event.data.giscus && event.data.giscus.setConfig && event.data.giscus.setConfig.theme;
    if (theme) document.getElementById('theme').textContent = theme;
  });
  parent.postMessage({ giscus: { discussion: { url: '${THREAD}', totalCommentCount: 0 } } }, '*');
</script></body></html>`;

/** Answer every giscus.app request with the stand-in, and return the list of what was asked for. */
async function standInGiscus(page: Page): Promise<string[]> {
  const requests: string[] = [];
  await page.route('https://giscus.app/**', async (route) => {
    const url = route.request().url();
    requests.push(url);
    if (url.startsWith('https://giscus.app/client.js')) {
      await route.fulfill({ contentType: 'text/javascript', body: CLIENT_JS });
    } else {
      await route.fulfill({ contentType: 'text/html', body: WIDGET });
    }
  });
  return requests;
}

const block = (page: Page) => page.locator('dk-page-comments');
const loadButton = (page: Page) => block(page).getByRole('button', { name: 'Load comments' });
const fallback = (page: Page) => block(page).getByRole('link', { name: 'Discuss on GitHub' });
const widgetParams = async (page: Page) =>
  new URL((await block(page).locator('iframe.giscus-frame').getAttribute('src')) ?? '').searchParams;

test('page comments fixture dist: the disclosure comes first, and nothing reaches giscus.app before the reader acts', async ({ page }) => {
  const requests = await standInGiscus(page);
  await gotoInMode(page, PAGE, 'light');
  const section = page.getByRole('region', { name: 'Comments' });
  await expect(section).toBeVisible();
  await expect(section.locator('[data-dk-comments-disclosure]')).toContainText('Comments are public.');
  await expect(section.locator('[data-dk-comments-disclosure]')).toContainText('example-org/example-docs');
  await expect(section.locator('[data-dk-comments-disclosure]')).toContainText('giscus.app and GitHub');
  await expect(section.locator('[data-dk-comments-disclosure]')).toContainText('Nothing is loaded until you choose to.');
  await expect(loadButton(page)).toBeVisible();
  await section.scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(requests).toEqual([]);
  await expect(block(page).locator('iframe')).toHaveCount(0);
});

test('page comments fixture dist: a draft page has no comments block', async ({ page }) => {
  const requests = await standInGiscus(page);
  await gotoInMode(page, DRAFT, 'light');
  await expect(page.locator('.dk-draft-notice')).toBeVisible();
  await expect(block(page)).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(requests).toEqual([]);
});

test('page comments fixture dist: the keyboard loads the thread the page maps to, and the link narrows to it', async ({ page }) => {
  const requests = await standInGiscus(page);
  await gotoInMode(page, PAGE, 'light');
  await expect(fallback(page)).toHaveAttribute('href', /discussions\?discussions_q=in%3Atitle%20%22fixture%3Aguides%2Fgetting-started%22$/);

  // Reach the button from the element before it with Tab, and press it with Enter.
  await block(page).locator('[data-dk-comments-disclosure] a').last().focus();
  await page.keyboard.press('Tab');
  await expect(loadButton(page)).toBeFocused();
  await page.keyboard.press('Enter');

  // Focus stays in the block, on the frame host, and the button is gone.
  await expect(block(page).locator('[data-dk-comments-frame]')).toBeFocused();
  await expect(loadButton(page)).toHaveCount(0);
  await expect(block(page).locator('iframe.giscus-frame')).toHaveCount(1);
  expect(requests[0]).toBe('https://giscus.app/client.js');

  const params = await widgetParams(page);
  expect(Object.fromEntries(params)).toMatchObject({
    repo: 'example-org/example-docs',
    'repo-id': 'R_placeholder',
    category: 'Page comments',
    'category-id': 'DIC_placeholder',
    mapping: 'specific',
    term: 'fixture:guides/getting-started',
    strict: '1',
    'emit-metadata': '1',
    theme: 'light',
    lang: 'en',
  });

  // giscus names the thread, and the fallback link now goes straight to it.
  await expect(fallback(page)).toHaveAttribute('href', THREAD);
});

test('page comments fixture dist: the widget follows the site light and dark toggle', async ({ page }) => {
  await standInGiscus(page);
  await gotoInMode(page, PAGE, 'dark');
  await loadButton(page).click();
  const theme = page.frameLocator('iframe.giscus-frame').locator('#theme');
  await expect(theme).toHaveText('dark');
  await page.locator('starlight-theme-select select').first().selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(theme).toHaveText('light');
  await page.locator('starlight-theme-select select').first().selectOption('dark');
  await expect(theme).toHaveText('dark');
});

test('page comments fixture dist: the return from a giscus sign-in loads the widget without a second click', async ({ page }) => {
  const requests = await standInGiscus(page);
  await gotoInMode(page, `${PAGE}?giscus=session-placeholder`, 'light');
  await expect(block(page).locator('iframe.giscus-frame')).toHaveCount(1);
  expect(requests).toContain('https://giscus.app/client.js');
});

test('page comments fixture dist: without JavaScript the reader keeps the GitHub link, and no button that does nothing', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const requests = await standInGiscus(page);
  await page.goto(PAGE);
  await expect(fallback(page)).toBeVisible();
  await expect(fallback(page)).toHaveAttribute('href', /^https:\/\/github\.com\/example-org\/example-docs\/discussions/);
  await expect(block(page).locator('[data-dk-comments-load]')).toBeHidden();
  expect(requests).toEqual([]);
  await context.close();
});

test('page comments fixture dist: on a phone the block fits and its targets are large enough', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await standInGiscus(page);
  await page.goto(PAGE);
  const box = await block(page).boundingBox();
  expect(box?.width ?? 0).toBeLessThanOrEqual(360);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  for (const target of [loadButton(page), fallback(page)]) {
    const size = await target.boundingBox();
    expect(size?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(size?.width ?? 0).toBeGreaterThanOrEqual(44);
  }
  await loadButton(page).tap();
  await expect(block(page).locator('iframe.giscus-frame')).toHaveCount(1);
  await context.close();
});

for (const mode of ['light', 'dark'] as const) {
  test(`page comments axe: no WCAG violation in the block, ${mode} mode`, async ({ page }) => {
    await standInGiscus(page);
    await gotoInMode(page, PAGE, mode);
    const results = await new AxeBuilder({ page }).include('dk-page-comments').withTags([...WCAG_TAGS]).analyze();
    expect(results.violations).toEqual([]);
  });
}
