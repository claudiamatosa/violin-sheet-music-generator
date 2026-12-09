import { chooseFile, openApp, recordText, type Scenario } from './helpers';
import { expect, test } from './test';

test('shows progress and can be cancelled', async ({ page }) => {
  await openApp(page, 'slow');
  await chooseFile(page);
  await expect(page.getByRole('heading', { name: 'Making your violin score' })).toBeVisible();
  const bar = page.getByRole('progressbar');
  await expect.poll(async () => Number(await bar.getAttribute('aria-valuenow'))).toBeGreaterThan(10);
  await expect(page.getByText('Keep this tab open until the score is ready.')).toBeVisible();
  const credits = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Private and open source' }) });
  await expect(credits).toContainText('processed on this device and never uploaded');
  const demucs = credits.getByRole('link', { name: /^HTDemucs by Meta/ });
  await expect(demucs).toHaveAttribute('href', 'https://github.com/facebookresearch/demucs');
  await expect(demucs).toHaveAttribute('target', '_blank');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'From audio to violin score' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  // A cancelled song must not finish later and take over the page.
  await page.waitForTimeout(1500);
  await expect(page.getByText('Ready to export')).toHaveCount(0);
});

const failures: [Scenario, string][] = [
  ['unsupported', 'Scores can’t be made in this browser'],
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
    await expect(page.getByLabel('Open saved project')).toBeAttached();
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
  const seen = await recordText(page, '.step');
  await chooseFile(page);
  const log = page.getByRole('log', { name: 'What’s happening' });
  for (const entry of [
    'Opened northbound.mp3, 0:12 long',
    'The audio tools are ready',
    'Separated the voice from the backing',
    'Found 22 notes, and tidied away 3 slides and stray sounds',
  ])
    await expect(log).toContainText(entry);
  // The current step also shows how much of the song is finished.
  const steps = await seen();
  for (const step of ['Separate the voice', 'Find the notes'])
    expect(steps.filter((text) => text.includes(step)).join()).toContain('Finished 0:06 of 0:12');
});
