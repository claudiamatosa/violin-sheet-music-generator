import { expect, test } from '@playwright/test';
import { chooseFile, openApp, reachPractice, reachReview } from './helpers';

const importTitle = 'From audio to violin score';

test('gives every page its own address', async ({ page }) => {
  await openApp(page);
  await chooseFile(page);
  await expect(page).toHaveURL(/#\/songs\/[\w-]+\/review$/);
  await page.getByRole('link', { name: 'Open full score' }).click();
  await expect(page).toHaveURL(/#\/songs\/[\w-]+\/practice$/);
});

test('moves between pages with the browser’s back and forward buttons', async ({ page }) => {
  await reachPractice(page);
  await page.goBack();
  await expect(page.getByText('Ready to export')).toBeVisible();
  // Processing is finished, so Back skips it.
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
  await page.goForward();
  await expect(page.getByText('Ready to export')).toBeVisible();
});

test('keeps the score while looking at the import page', async ({ page }) => {
  await reachReview(page);
  const workflow = page.getByRole('navigation', { name: 'Workflow' });
  await workflow.getByRole('link', { name: 'Import audio' }).click();
  await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
  await workflow.getByRole('link', { name: 'Review & export' }).click();
  await expect(page.getByText('Ready to export')).toBeVisible();
});

test('stops processing when leaving with the back button', async ({ page }) => {
  await openApp(page, 'slow');
  await chooseFile(page);
  await expect(page).toHaveURL(/#\/processing$/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
  await page.waitForTimeout(3500);
  await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
  // There is nothing left to go forward to.
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveCount(0);
});

for (const path of ['processing', 'nowhere']) {
  test(`opens the import page when /${path} has nothing to show`, async ({ page }) => {
    await page.goto(`/?engine=ok#/${path}`);
    await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);
  });
}

test('offers a way back if a page crashes', async ({ page }) => {
  // Breaks drawing on the practice page, which needs the browser’s size observer.
  await reachReview(page);
  await page.evaluate(() => Reflect.deleteProperty(window, 'ResizeObserver'));
  await page.getByRole('link', { name: 'Open full score' }).click();
  await expect(page.getByRole('alert')).toContainText('Something went wrong');
  await page.getByRole('link', { name: 'Start again' }).click();
  await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
});
