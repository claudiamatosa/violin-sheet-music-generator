import { chooseFile, openApp, reachPractice, reachReview } from './helpers';
import { expect, test } from './test';

const importTitle = 'Make a violin score';

test('gives every page its own address', async ({ page }) => {
  await openApp(page);
  await chooseFile(page);
  await expect(page).toHaveURL(/#\/songs\/[\w-]+\/review$/);
  await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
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
  await workflow.getByRole('link', { name: 'Import' }).click();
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

test.describe('with a broken page', { tag: '@chrome' }, () => {
  test.use({ expectedErrors: /ResizeObserver is not defined/ });

  test('offers a way back if a page crashes', async ({ page }) => {
    // Breaks drawing on the practice page, which needs the browser’s size observer.
    await reachReview(page);
    await page.evaluate(() => Reflect.deleteProperty(window, 'ResizeObserver'));
    await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Something went wrong');
    await page.getByRole('link', { name: 'Start again' }).click();
    await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
  });
});

test('skips to the content from the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no keyboard');
  await reachReview(page);
  await page.locator('.skip-link').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await expect(page).toHaveURL(/review$/);
});

test('offers only the steps that a song is ready for', async ({ page }) => {
  await openApp(page);
  const steps = page.getByRole('navigation', { name: 'Workflow' }).getByRole('link');
  const closed = steps.and(page.locator('[aria-disabled=true]'));
  await expect(steps).toHaveCount(4);
  await expect(closed).toHaveCount(3);
  await steps.nth(3).click({ force: true });
  await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
  await chooseFile(page);
  await expect(page.getByText('Ready to export')).toBeVisible();
  await expect(closed).toHaveCount(0);
  await expect(steps.nth(1)).toHaveAttribute('aria-current', 'step');
});

test('reaches the songs from every page', async ({ page }) => {
  const title = page.getByRole('heading', { level: 1, name: 'Your songs' });
  const link = page.getByRole('complementary').getByRole('link', { name: 'Your songs' });
  await reachReview(page);
  const review = page.url();
  for (const address of [
    review,
    review.replace('review', 'edit'),
    review.replace('review', 'practice'),
    '/?engine=ok',
  ]) {
    await page.goto(address);
    await expect(link).toBeInViewport();
    await link.click();
    await expect(title).toBeVisible();
    await expect(link).toHaveAttribute('aria-current', 'page');
  }
  await page.getByRole('link', { name: 'Open northbound' }).click();
  await page.getByRole('banner').getByRole('link', { name: 'Your songs' }).click();
  await expect(title).toBeVisible();
});

test('starts a new score from every page', async ({ page }) => {
  const link = page.getByRole('banner').getByRole('link', { name: 'New score' });
  await reachReview(page);
  const review = page.url();
  for (const address of [
    review,
    review.replace('review', 'edit'),
    review.replace('review', 'practice'),
    '/?engine=ok#/songs',
  ]) {
    await page.goto(address);
    await link.click();
    await expect(page.getByRole('heading', { level: 1, name: importTitle })).toBeVisible();
    await expect(link).toBeVisible();
  }
});
