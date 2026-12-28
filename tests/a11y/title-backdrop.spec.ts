// The title backdrop (ADR-0097, #562) in a browser: the `open-door-*` projects serve
// the chrome fixture with the Open Door pages (src/tests/fixtures/chrome/
// open-door-pages.mjs), themed and with no theme, in light and dark.
//
// Contrast is measured on the pixels behind the text, not on the tokens: the text is
// made transparent, the box behind it is captured, and the worst pixel is compared
// with the text's own colour. The same is done with the art blocked, for the solid
// fallback.
import { createRequire } from 'node:module';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { WCAG_TAGS, baseFor } from './routes';
import { gotoInMode, modeOf } from './mode';

// Sharp decodes the captures; it is installed with the example (Astro's image service).
const sharp = createRequire(path.resolve('example/package.json'))('sharp') as typeof import('sharp');

const ART = '/guides/chapter-art/';
const LONG = '/guides/chapter-long/';
const DEFAULT = '/guides/chapter-default/';
const MISSING = '/guides/chapter-missing/';
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 800 },
  { width: 390, height: 844 },
];

const luminance = ([r, g, b]: number[]) => {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const rgb = (css: string) => (/rgba?\(([^)]+)\)/.exec(css)?.[1] ?? '0,0,0').split(',').slice(0, 3).map((n) => Math.round(Number(n)));

/** The lowest contrast between `selector`'s text colour and any pixel behind it. */
async function worstContrast(page: Page, selector: string): Promise<number> {
  const target = page.locator(`.dk-title__body ${selector}`).first();
  const fg = rgb(await target.evaluate((el) => getComputedStyle(el).color));
  const box = (await target.boundingBox())!;
  await page.addStyleTag({ content: `.dk-title__body ${selector} { color: transparent !important; text-shadow: none !important; }` });
  const shot = await page.screenshot({ clip: box, animations: 'disabled' });
  const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let worst = Infinity;
  for (let i = 0; i < info.width * info.height * 3; i += 3) worst = Math.min(worst, ratio(fg, [data[i], data[i + 1], data[i + 2]]));
  return worst;
}

test.describe('title backdrop', () => {
  for (const viewport of VIEWPORTS) {
    test(`layout at ${viewport.width}px: one h1, art and text placed, no overflow`, async ({ page }, testInfo) => {
      await page.setViewportSize(viewport);
      await gotoInMode(page, `${baseFor(testInfo)}${LONG}`, modeOf(testInfo.project.name));
      const header = page.locator('header.dk-title--backdrop');
      await expect(header).toBeVisible();
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(header.locator('h1#_top')).toBeVisible();
      const art = (await header.locator('.dk-title__art').boundingBox())!;
      const body = (await header.locator('.dk-title__body').boundingBox())!;
      const h1 = (await header.locator('h1').boundingBox())!;
      // The long title wraps inside the block, never past it.
      expect(h1.x + h1.width).toBeLessThanOrEqual(body.x + body.width + 1);
      expect(await header.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      // The layout switches at a 30rem (480px) title column (ADR-0097).
      const narrow = (await header.evaluate((el) => el.getBoundingClientRect().width)) < 480;
      if (narrow) {
        // A compact crop above the text, at most 10rem tall.
        expect(art.y + art.height).toBeLessThanOrEqual(body.y + 1);
        expect(art.height).toBeLessThanOrEqual(160.5);
      } else {
        // The art fills the block, behind the text.
        expect(Math.abs(art.y - body.y)).toBeLessThan(1);
        expect(Math.abs(art.height - body.height)).toBeLessThan(1);
      }
    });
  }

  test('art that is not 3:1 is cropped to the block, which the text and the minimum size', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoInMode(page, `${baseFor(testInfo)}/guides/chapter-wide/`, modeOf(testInfo.project.name));
    const header = page.locator('header.dk-title--backdrop');
    const minHeight = await header.locator('.dk-title__body').evaluate((el) => parseFloat(getComputedStyle(el).minHeight));
    const body = (await header.locator('.dk-title__body').boundingBox())!;
    const art = (await header.locator('.dk-title__art').boundingBox())!;
    const width = (await header.boundingBox())!.width;
    // 16:9 art at this width would be width * 9/16 tall if its ratio sized the row.
    expect(art.height).toBeLessThan(width * (9 / 16) - 20);
    expect(Math.abs(art.height - body.height)).toBeLessThan(1);
    expect(body.height).toBeGreaterThanOrEqual(minHeight - 1);
  });

  test('a long unbroken word in the title wraps: the page never scrolls sideways', async ({ page }, testInfo) => {
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await gotoInMode(page, `${baseFor(testInfo)}${LONG}`, modeOf(testInfo.project.name));
      await page.locator('header.dk-title--backdrop h1').evaluate((h1) => {
        h1.textContent = `Chapter ${'Supercalifragilisticexpialidocious'.repeat(3)} opener`;
      });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test('text over the art and over the solid fallback has 4.5:1 or more, measured on the pixels', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mode = modeOf(testInfo.project.name);
    await gotoInMode(page, `${baseFor(testInfo)}${ART}`, mode);
    for (const selector of ['h1', '.dk-band__desc', '.dk-band__updated']) {
      expect(await worstContrast(page, selector), `${selector} over the art`).toBeGreaterThanOrEqual(4.5);
    }
    // The art never arrives: the scrim sits on the solid fallback.
    await page.route('**/_astro/art.*', (route) => route.abort());
    await gotoInMode(page, `${baseFor(testInfo)}${ART}`, mode);
    for (const selector of ['h1', '.dk-band__desc']) {
      expect(await worstContrast(page, selector), `${selector} over the fallback`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('the art is decorative unless named, and takes no focus', async ({ page }, testInfo) => {
    const mode = modeOf(testInfo.project.name);
    await gotoInMode(page, `${baseFor(testInfo)}${ART}`, mode);
    await expect(page.locator('.dk-title__img')).toHaveAttribute('alt', '');
    expect(await page.locator('.dk-title__art').evaluate((el) => el.querySelectorAll('a, button, [tabindex]').length)).toBe(0);
    // The skip link's target, the H1, is the one inside the opener.
    await expect(page.locator('a[href="#_top"]').first()).toHaveCount(1);
    await expect(page.locator('header.dk-title--backdrop #_top')).toHaveCount(1);
    await gotoInMode(page, `${baseFor(testInfo)}${LONG}`, mode);
    await expect(page.locator('.dk-title__img')).toHaveAttribute('alt', 'A pale gradient with a gold sun on the right');
  });

  test('the first focus stops are the same as on a plain page', async ({ page }, testInfo) => {
    const mode = modeOf(testInfo.project.name);
    const stops = async (route: string) => {
      await gotoInMode(page, `${baseFor(testInfo)}${route}`, mode);
      const seen: string[] = [];
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el) return '';
          const href = el.getAttribute('href') ?? '';
          // A page's own links differ; record where focus is, not which page it names.
          return `${el.tagName}${el.closest('header.dk-title') ? ' in title' : ''}${href.startsWith('#') ? ` ${href}` : ''}`;
        }));
      }
      return seen;
    };
    const backdrop = await stops(ART);
    expect(backdrop.some((s) => s.includes('in title'))).toBe(false);
    expect(backdrop).toEqual(await stops(MISSING));
  });

  test('default art, and a plain title when the art is not there', async ({ page }, testInfo) => {
    const mode = modeOf(testInfo.project.name);
    await gotoInMode(page, `${baseFor(testInfo)}${DEFAULT}`, mode);
    await expect(page.locator('header.dk-title--backdrop')).toHaveAttribute('data-dk-title-backdrop', 'default');
    await gotoInMode(page, `${baseFor(testInfo)}${MISSING}`, mode);
    await expect(page.locator('.dk-title')).toHaveCount(0);
    await expect(page.locator('h1#_top')).toHaveText('Chapter missing');
  });

  test('search finds the title and the band text of a backdrop page', async ({ page }, testInfo) => {
    const base = baseFor(testInfo);
    await gotoInMode(page, `${base}${ART}`, modeOf(testInfo.project.name));
    const urls = await page.evaluate(async (pagefind) => {
      const pf = await import(pagefind);
      await pf.init?.();
      const found: string[] = [];
      for (const query of ['Chapter art', 'chapter opener with page art']) {
        const { results } = await pf.search(query);
        for (const r of results.slice(0, 5)) found.push(`${query}: ${(await r.data()).url}`);
      }
      return found;
    }, `${base}/pagefind/pagefind.js`);
    expect(urls).toContain(`Chapter art: ${base}${ART}`);
    expect(urls).toContain(`chapter opener with page art: ${base}${ART}`);
  });

  for (const route of [ART, DEFAULT]) {
    test(`axe: ${route}`, async ({ page }, testInfo) => {
      await gotoInMode(page, `${baseFor(testInfo)}${route}`, modeOf(testInfo.project.name));
      const results = await new AxeBuilder({ page }).include('header.dk-title').withTags([...WCAG_TAGS]).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
