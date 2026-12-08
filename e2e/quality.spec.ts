import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { chooseFile, openApp, reachEditor, reachPractice, reachReview } from './helpers';

const chooseFirstNote = async (page: Page) => {
  await reachEditor(page);
  await page.getByRole('application').press('ArrowRight');
  await page.getByRole('tab', { name: 'Symbols' }).click();
};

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
  songs: async (page) => {
    await reachReview(page);
    await page.getByRole('link', { name: 'Your songs' }).click();
    await page.getByRole('button', { name: 'Rename northbound' }).waitFor();
  },
  'deleting a song': async (page) => {
    await screens.songs(page);
    await page.getByRole('button', { name: 'Delete northbound' }).click();
  },
  editor: async (page) => {
    if (test.info().project.name !== 'phone') return chooseFirstNote(page);
    await reachReview(page);
    await page.getByRole('link', { name: 'Edit score' }).click();
    await page.getByText('Editing needs a bigger screen').waitFor();
  },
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

test('header fits at every width', async ({ page }) => {
  await reachPractice(page);
  for (const width of [360, 412, 701, 768, 834, 1000, 1001, 1100, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const isCut = await page.evaluate(() => {
      const header = document.querySelector('.workspace__header')!;
      const crumb = header.querySelector('p')!.getBoundingClientRect();
      const actions = header.querySelector('.workspace__actions')!.getBoundingClientRect();
      const name = header.querySelector('strong')!.getBoundingClientRect();
      const overlaps = crumb.right > actions.left && crumb.bottom > actions.top && crumb.top < actions.bottom;
      return document.documentElement.scrollWidth > innerWidth || overlaps || name.width < 40;
    });
    expect(isCut, `${width} pixels wide`).toBe(false);
  }
});

test('can be used with the keyboard alone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no keyboard');
  await reachPractice(page);
  await page.getByRole('button', { name: 'Play' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeFocused();
});
