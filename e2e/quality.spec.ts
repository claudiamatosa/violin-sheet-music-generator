import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { chooseFile, openApp, reachPractice, reachReview } from './helpers';

const screens: Record<string, (page: Page) => Promise<unknown>> = {
  import: async (page) => {
    await openApp(page);
    await page.getByRole('heading', { level: 1 }).waitFor();
  },
  processing: async (page) => {
    await openApp(page, 'slow');
    await chooseFile(page);
    await page.getByRole('progressbar').waitFor();
  },
  error: async (page) => {
    await openApp(page, 'no-melody');
    await chooseFile(page);
    await page.getByRole('alert').waitFor();
  },
  review: reachReview,
  practice: reachPractice,
};

for (const [name, open] of Object.entries(screens)) {
  test(`${name} screen is accessible and fits the window`, async ({ page }) => {
    await open(page);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('can be used with the keyboard alone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no keyboard');
  await reachPractice(page);
  await page.getByRole('button', { name: 'Play' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeFocused();
});
