import { button, changes, panel, score } from './editor';
import { chooseFile, openApp, recordText, saved, toSongs } from './helpers';
import { expect, type Page, test } from './test';

/** A triplet, an acciaccatura, and a change from 4/4 to 3/8 and back. */
async function openWaltz(page: Page) {
  await openApp(page);
  await chooseFile(page, 'exact-rhythm.musicxml');
  await expect(page.getByRole('heading', { level: 1, name: 'Triplet Waltz' })).toBeVisible();
  await page.locator('.vf-note').first().waitFor();
}

test('draws triplets, grace notes and time changes as written', async ({ page }) => {
  await openWaltz(page);
  await expect(page.getByText('4 measures', { exact: false })).toBeVisible();
  const drawn = page.locator('.score-view svg').first();
  await expect(drawn.locator('.vf-tuplet, .vf-tupletbracket').first()).toBeAttached();
  // Ten notes and the grace note before the F. The grace note has no class of its own.
  await expect(drawn.locator('.vf-notehead')).toHaveCount(11);
  // 4/4, 3/8 and 4/4 again, and a courtesy time signature where a line ends before a change.
  expect(await drawn.locator('.vf-timesignature').count()).toBeGreaterThanOrEqual(3);
});

test('practises with clicks through the time changes', async ({ page }) => {
  await openWaltz(page);
  await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Metronome only' })).toBeChecked();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByTestId('measure')).toContainText(/Measure [2-4] of 4/, { timeout: 15_000 });
});

test('keeps a triplet whole while editing, and removes it when asked', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'The editor needs a bigger screen.');
  await openWaltz(page);
  await page.getByRole('navigation', { name: 'Workflow' }).getByRole('link', { name: 'Edit', exact: true }).click();
  await page.locator('.vf-note').first().waitFor();
  await score(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(panel(page)).toContainText('Measure 1 · Beat 1 · In a triplet');
  await expect(panel(page)).toContainText('This note is part of a triplet, so its length stays as written.');
  await expect(button(page, 'Quarter note')).toBeDisabled();
  await expect(panel(page).getByRole('button', { name: 'Later' })).toBeDisabled();
  await page.keyboard.press('ArrowUp');
  await expect(changes(page)).toHaveText('1 change');
  await expect(panel(page)).toContainText('In a triplet');

  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expect(panel(page)).toContainText('With 1 grace note');
  await page.keyboard.press('ArrowLeft');
  await expect(panel(page)).toContainText('In a triplet');

  await panel(page).getByRole('button', { name: 'Remove triplet' }).click();
  await expect(changes(page)).toHaveText('2 changes');
  await expect(page.getByText(/shortened|removed/)).toBeVisible();
  await expect(panel(page)).not.toContainText('In a triplet');
  await expect(button(page, 'Eighth note')).toHaveAttribute('aria-pressed', 'true');

  await saved(page);
  await page.reload();
  await page.locator('.vf-note').first().waitFor();
  await expect(changes(page)).toHaveText('2 changes');
  await expect(page.locator('.vf-tuplet, .vf-tupletbracket')).toHaveCount(0);
});

test('keeps a song with triplets in this browser', async ({ page }) => {
  await openWaltz(page);
  await saved(page);
  await page.reload();
  await toSongs(page);
  await page.getByRole('link', { name: 'Open Triplet Waltz' }).first().click();
  await page.locator('.vf-note').first().waitFor();
  await expect(page.locator('.vf-tuplet, .vf-tupletbracket').first()).toBeAttached();
});

test('opens a song saved before scores counted in ticks', async ({ page }) => {
  await openApp(page);
  await page.getByLabel('Open saved project').setInputFiles('e2e/fixtures/version3-sheet.counterpoint');
  await expect(page.getByRole('heading', { level: 1, name: /Winter Song/ })).toBeVisible();
  await page.locator('.vf-note').first().waitFor();
  await expect(page.getByText('8 measures', { exact: false }).first()).toBeVisible();
});

test('marks the beats of each time signature while playing', async ({ page }) => {
  await openWaltz(page);
  await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
  const beats = await recordText(page, '.beat-marker', 'data-beat');
  await page.getByRole('button', { name: 'Play' }).click();
  // 4/4, two measures of 3/8, and 4/4 again.
  await expect.poll(async () => (await beats()).join(''), { timeout: 15_000 }).toMatch(/^12341231231234/);
});
