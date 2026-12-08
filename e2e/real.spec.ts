import { expect, test } from './test';

// Uses the real models on a real song. Set SONG to the path of an audio file with clear singing.
test('makes a score with the real audio models @real', async ({ page }) => {
  test.setTimeout(15 * 60_000);
  page.on('console', (message) => message.type() === 'error' && console.log(message.text()));
  await page.goto('/?engine=real');
  await page.getByLabel('Choose audio file').setInputFiles(process.env.SONG!);
  // Whichever comes first, so a failure is reported at once.
  await expect(page.getByText('Ready to export').or(page.getByRole('alert'))).toBeVisible({ timeout: 14 * 60_000 });
  await expect(page.getByRole('alert')).toHaveCount(0);
  // The models' memory goes with their worker.
  expect(page.workers()).toHaveLength(0);
  await expect(
    page
      .getByRole('img', { name: /Score preview/ })
      .locator('svg')
      .first(),
  ).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('review.png'), fullPage: true });
  await page.getByRole('main').getByRole('link', { name: 'Practice score' }).click();
  await page.getByRole('slider', { name: 'Position' }).fill('60');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('.current-note').first()).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: test.info().outputPath('practice.png') });
  await page.getByRole('link', { name: 'Edit score' }).click();
  await page.locator('.vf-note').first().waitFor();
  const score = page.getByRole('application');
  while (!(await page.getByText('Selected note').isVisible())) await score.press('ArrowRight');
  await score.press('ArrowUp');
  await expect(page.getByText('Saved in this browser')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('changes')).toHaveText('1 change');
  await page.locator('.vf-note').first().waitFor();
  await page.screenshot({ path: test.info().outputPath('edit.png') });
});
