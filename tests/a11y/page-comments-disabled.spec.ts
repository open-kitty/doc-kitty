// Page comments are off by default (ADR-0094). The example does not set
// `feedback.comments`, so its pages must carry no comments block and make no request
// to giscus.app, however far the reader scrolls. Runs in the example's projects.
import { expect, test } from '@playwright/test';
import { gotoInMode, modeOf } from './mode';

const PAGES = ['/doc-kitty/example/', '/doc-kitty/example/guides/', '/doc-kitty/example/adr/'];

for (const path of PAGES) {
  test(`page comments disabled: ${path} makes no giscus request`, async ({ page }, testInfo) => {
    const requests: string[] = [];
    page.on('request', (request) => {
      if (/giscus/i.test(request.url())) requests.push(request.url());
    });
    await gotoInMode(page, path, modeOf(testInfo.project.name));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForLoadState('networkidle');
    await expect(page.locator('dk-page-comments, .dk-comments')).toHaveCount(0);
    expect(await page.evaluate(() => customElements.get('dk-page-comments'))).toBeUndefined();
    expect(requests).toEqual([]);
  });
}
