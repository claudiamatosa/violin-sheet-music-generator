import { expect, test } from '@playwright/test';
import { reachPractice } from './helpers';

test('follows the written notes during playback', async ({ page }) => {
  await reachPractice(page);
  const current = page.locator('.current-note');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(current.first()).toBeVisible();
  const first = await current.first().getAttribute('id');
  await expect.poll(() => current.first().getAttribute('id')).not.toBe(first);
  await expect(page.getByTestId('measure')).toContainText(/Measure \d+ of \d+ · Beat \d/);
});

test('jumps to another place in the score', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('slider', { name: 'Position' }).fill('8');
  await expect(page.getByTestId('playback-time')).toHaveText(/^0:08/);
  await expect(page.getByTestId('measure')).toContainText('Measure 5 of');
});

test('stops at the end and can play again', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('slider', { name: 'Position' }).fill('11.5');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  await expect(page.getByTestId('playback-time')).toHaveText(/^0:00/);
});

test('changes the accompaniment without stopping', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('button', { name: 'Play' }).click();
  for (const choice of ['No backing', 'Cleaned backing', 'Metronome only', 'Backing + metronome']) {
    await page.getByRole('radio', { name: choice, exact: true }).check({ force: true });
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  }
});

test('turns note following off', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('switch', { name: 'Follow notes' }).click();
  await page.getByRole('slider', { name: 'Position' }).fill('4');
  await expect(page.locator('.current-note')).toHaveCount(0);
});

test('keeps the difficulty when going back to review', async ({ page }) => {
  await reachPractice(page);
  await page.getByRole('link', { name: 'Back to review' }).click();
  await page.getByRole('radio', { name: 'Intermediate' }).check({ force: true });
  await page.getByRole('link', { name: 'Open full score' }).click();
  await expect(page.getByTestId('difficulty')).toHaveText('Intermediate');
});
