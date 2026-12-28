// Tables (ADR-0098, #564) in a browser, on the `open-door-*` projects: the scroll
// region (keyboard, focus ring, name) and the opt-in stacked rows on a narrow column,
// checked in Chromium's accessibility tree and with axe. What this cannot show: how
// WebKit/VoiceOver, Firefox/NVDA or JAWS read a stacked table. The explicit ARIA
// table roles are there for those engines; this lane only has Chromium.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { WCAG_TAGS, baseFor } from './routes';
import { gotoInMode, modeOf } from './mode';

const PAGE = '/guides/tables/';
const region = (page: import('@playwright/test').Page, name: string) => page.getByRole('region', { name, exact: true });

test.describe('tables', () => {
  test('every table is a named region a keyboard user can focus and scroll', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await gotoInMode(page, `${baseFor(testInfo)}${PAGE}`, modeOf(testInfo.project.name));
    for (const name of ['Table: Fields', 'Table: Comparison', 'Table: Wide']) await expect(region(page, name)).toHaveCount(1);
    const wide = region(page, 'Table: Wide');
    expect(await wide.evaluate((el) => el.scrollWidth > el.clientWidth), 'the wide table overflows its region').toBe(true);
    // Reached from the keyboard, so :focus-visible applies and the ring shows.
    await wide.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(wide).toBeFocused();
    expect(await wide.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => wide.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });

  test('wide: the marked table is an ordinary table', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoInMode(page, `${baseFor(testInfo)}${PAGE}`, modeOf(testInfo.project.name));
    const table = region(page, 'Table: Fields').locator('table');
    expect(await table.evaluate((el) => getComputedStyle(el).display)).toBe('table');
    await expect(table.locator('thead')).toBeVisible();
  });

  test('narrow: the marked table stacks with header labels; the matrix does not', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoInMode(page, `${baseFor(testInfo)}${PAGE}`, modeOf(testInfo.project.name));
    const stacked = region(page, 'Table: Fields');
    const cell = stacked.locator('tbody td').first();
    expect(await cell.evaluate((el) => getComputedStyle(el).display)).toBe('block');
    expect(await cell.evaluate((el) => getComputedStyle(el, '::before').content)).toContain('Field');
    // The header row is out of sight, not out of the tree.
    expect(await stacked.locator('thead').evaluate((el) => el.getBoundingClientRect().height)).toBeLessThanOrEqual(1);
    expect(await stacked.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'a stacked table needs no sideways scroll').toBe(true);
    const matrix = region(page, 'Table: Comparison').locator('table');
    expect(await matrix.evaluate((el) => getComputedStyle(el).display)).toBe('table');
  });

  test('narrow: a theme restyles the label through its tokens alone', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoInMode(page, `${baseFor(testInfo)}${PAGE}`, modeOf(testInfo.project.name));
    const cell = region(page, 'Table: Fields').locator('tbody td').first();
    const label = () => cell.evaluate((el) => {
      const css = getComputedStyle(el, '::before');
      return { color: css.color, weight: css.fontWeight };
    });
    const before = await label();
    await page.addStyleTag({ content: ':root { --dk-table-stack-label-color: rgb(1, 2, 3); --dk-table-stack-label-weight: 800; }' });
    expect(await label()).toEqual({ color: 'rgb(1, 2, 3)', weight: '800' });
    expect(before.color).not.toBe('rgb(1, 2, 3)');
  });

  test('narrow: the stacked table is still a table in the accessibility tree', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoInMode(page, `${baseFor(testInfo)}${PAGE}`, modeOf(testInfo.project.name));
    const stacked = region(page, 'Table: Fields');
    const table = stacked.getByRole('table');
    await expect(table).toHaveCount(1);
    await expect(table.getByRole('columnheader')).toHaveText(['Field', 'Required', 'Meaning']);
    await expect(table.getByRole('row')).toHaveCount(4);
    await expect(table.getByRole('cell')).toHaveCount(9);
    // The generated label has empty alternative text, so a cell's name is its value only.
    await expect(table.getByRole('cell').nth(1)).toHaveAccessibleName('yes');
    const snapshot = await stacked.ariaSnapshot();
    expect(snapshot).toContain('table');
    expect(snapshot).toContain('columnheader "Field"');
  });

  for (const width of [1440, 390]) {
    test(`axe at ${width}px: the table regions`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await gotoInMode(page, `${baseFor(testInfo)}${PAGE}`, modeOf(testInfo.project.name));
      const results = await new AxeBuilder({ page }).include('.dk-table-scroll').withTags([...WCAG_TAGS]).analyze();
      expect(results.violations).toEqual([]);
    });
  }

  test('MDX: the expression-comment marker stacks its table', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoInMode(page, `${baseFor(testInfo)}/guides/tables-mdx/`, modeOf(testInfo.project.name));
    expect(await region(page, 'Table: Fields').locator('tbody td').first().evaluate((el) => getComputedStyle(el).display)).toBe('block');
  });
});
