import { expect, test } from '@playwright/test';
import { chooseFile, openApp, type Scenario } from './helpers';

test('shows progress and can be cancelled', async ({ page }) => {
  await openApp(page, 'slow');
  await chooseFile(page);
  await expect(page.getByRole('heading', { name: 'Making your violin score' })).toBeVisible();
  const bar = page.getByRole('progressbar');
  await expect.poll(async () => Number(await bar.getAttribute('aria-valuenow'))).toBeGreaterThan(10);
  await expect(page.getByText('Your song stays on this device.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'From audio to violin score' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  // A cancelled song must not finish later and take over the page.
  await page.waitForTimeout(1500);
  await expect(page.getByText('Ready to export')).toHaveCount(0);
});

const failures: [Scenario, string][] = [
  ['unsupported', 'This browser can’t make scores'],
  ['download', 'The audio tools didn’t download'],
  ['no-melody', 'We couldn’t find a clear melody'],
  ['no-beat', 'We couldn’t find a steady beat'],
  ['failed', 'Something went wrong'],
];

for (const [scenario, message] of failures) {
  test(`explains the "${scenario}" failure and lets you start again`, async ({ page }) => {
    await openApp(page, scenario);
    await chooseFile(page);
    await expect(page.getByRole('alert')).toContainText(message);
    await expect(page.getByLabel('Open practice file')).toBeAttached();
    await expect(page.getByLabel(/Choose (another|audio) file/)).toBeAttached();
  });
}

test('tries the same song again after a failed download', async ({ page }) => {
  await openApp(page, 'download');
  await chooseFile(page);
  await expect(page.getByRole('alert')).toContainText('The audio tools didn’t download');
  await page.evaluate(() => history.replaceState(null, '', '?engine=ok'));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Ready to export')).toBeVisible();
});

test('keeps a readable log of what has happened', async ({ page }) => {
  await openApp(page, 'slow');
  await chooseFile(page);
  const log = page.getByRole('log', { name: 'What’s happening' });
  await expect(log).toContainText('Opened northbound.mp3, 0:12 long');
  await expect(log).toContainText('The audio tools are ready');
  // The current step says how far through the song it is.
  await expect(page.getByRole('listitem').filter({ hasText: 'Separate the voice' })).toContainText('0:06 of 0:12');
  await expect(log).toContainText('Separated the voice from the backing');
  await expect(page.getByRole('listitem').filter({ hasText: 'Find the notes' })).toContainText('0:06 of 0:12');
  await expect(log).toContainText('Found 22 notes, and tidied away 3 slides and stray sounds');
});
