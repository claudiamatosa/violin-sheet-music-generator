import { chooseFile, openApp, reachReview } from './helpers';
import { expect, test } from './test';

test('works in a folder, as on GitHub Pages', async ({ page, baseURL }) => {
  await page.route('**/some/folder/**', async (route) =>
    route.fulfill({ response: await route.fetch({ url: route.request().url().replace('/some/folder/', '/') }) }),
  );
  await page.goto(`${baseURL}/some/folder/?engine=ok`);
  await chooseFile(page);
  await expect(page.getByText('Ready to export')).toBeVisible();
  await expect(page.locator('.score-view svg').first()).toBeVisible();
  await page.reload();
  await expect(page.locator('.score-view svg').first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'northbound' })).toBeVisible();
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('starts the real audio worker, which says when a computer cannot run it', async ({ page }) => {
  // Without a graphics chip the worker stops before downloading anything.
  await page.context().addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
  const models: string[] = [];
  await page.context().route('**/huggingface.co/**', (route) => {
    models.push(route.request().url());
    return route.abort();
  });
  await page.goto('/?engine=real');
  await chooseFile(page);
  await expect(page.getByRole('alert')).toContainText(
    /Scores can’t be made in this browser|The audio tools didn’t download/,
  );
});

test.describe('when a new version has replaced the files of an open tab', () => {
  test.use({ expectedErrors: /Failed to load resource|dynamically imported module/ });

  test('offers to start again instead of showing an empty score', async ({ page }) => {
    await page.route('**/opensheetmusicdisplay*.js', (route) => route.fulfill({ status: 404 }));
    await openApp(page);
    await chooseFile(page);
    await expect(page.getByRole('alert')).toContainText('Something went wrong');
    await page.unroute('**/opensheetmusicdisplay*.js');
    await page.getByRole('link', { name: 'Start again' }).click();
    // The song was saved before the score failed to draw.
    await page.getByRole('link', { name: 'Open northbound' }).click();
    await expect(page.getByText('Ready to export')).toBeVisible();
  });

  test('tries again when the connection drops for a moment', async ({ page }) => {
    await page.route('**/opensheetmusicdisplay*.js', (route) => route.abort(), { times: 1 });
    await openApp(page);
    await chooseFile(page);
    await expect(page.locator('.score-view svg').first()).toBeVisible();
  });

  test('says when a PDF cannot be made, and lets someone try again', async ({ page }) => {
    await reachReview(page);
    await page.route('**/jspdf*.js', (route) => route.fulfill({ status: 404 }));
    await page.getByRole('button', { name: 'Download PDF' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download PDF' })).toBeEnabled();
  });
});
