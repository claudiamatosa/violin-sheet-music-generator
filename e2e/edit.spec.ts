import { button, changes, note, panel, score } from './editor';
import { download, openApp, reachEditor, reachReview, SAVE_FILE, saved, toReview } from './helpers';
import { expect, test } from './test';

test('drags a note to a new pitch, then undoes and redoes it', async ({ page }) => {
  await reachEditor(page);
  await expect(changes(page)).toHaveText('No changes yet');
  const from = await note(page, 2);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await expect(panel(page)).toContainText('B4');
  await page.mouse.move(from.x, from.y - 9, { steps: 4 });
  await page.mouse.up();
  await expect(panel(page)).toContainText('D5');
  await expect(changes(page)).toHaveText('1 change');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(panel(page)).toContainText('B4');
  await expect(changes(page)).toHaveText('No changes yet');
  await button(page, 'Redo').click();
  await expect(panel(page)).toContainText('D5');
});

test('moves a note in time by dragging it sideways', async ({ page }) => {
  await reachEditor(page);
  const from = await note(page, 1);
  const to = await note(page, 2);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, from.y, { steps: 5 });
  await page.mouse.up();
  await expect(panel(page)).toContainText('Measure 1 · Beat 3');
  await expect(page.getByText('1 note was removed to keep the music in time.')).toBeVisible();
});

test('edits with the keyboard alone', async ({ page }) => {
  await reachEditor(page);
  await score(page).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await expect(panel(page)).toContainText('B4');
  await page.keyboard.press('Delete');
  await expect(panel(page)).toContainText('Selected rest');
  await expect(changes(page)).toHaveText('2 changes');
});

test('adds a note and a rest where they are placed', async ({ page }) => {
  await reachEditor(page);
  const place = await note(page, 2);
  await button(page, 'Add rest').click();
  await page.mouse.click(place.x, place.y);
  await button(page, 'Select').click();
  await expect(panel(page)).toContainText('Selected restMeasure 1 · Beat 3');
  await button(page, 'Add note').click();
  await button(page, 'Eighth note').click();
  await page.mouse.click(place.x, place.y);
  await page.keyboard.press('Escape');
  await button(page, 'Select').click();
  await expect(panel(page)).toContainText('Selected noteMeasure 1 · Beat 3');
  await expect(panel(page)).toContainText('Eighth note');
  await expect(changes(page)).toHaveText('2 changes');
});

test('adds symbols, which reach the score and its exports', async ({ page }) => {
  await reachEditor(page);
  await score(page).press('ArrowRight');
  await page.getByRole('tab', { name: 'Symbols' }).click();
  for (const name of ['Hold', 'Break', 'Up bow', 'Third finger', 'Loud', 'Slur', 'Getting softer'])
    await button(page, name).click();
  await expect(changes(page)).toHaveText('7 changes');
  // The library draws no breaks itself, so the app adds them.
  await expect(page.locator('.score-view').getByText('//')).toBeVisible();
  await button(page, 'End later').click();
  await expect(panel(page)).toContainText('Slur ends onMeasure 1 · Beat 3');
  await toReview(page);
  await expect(page.getByText('8 changes')).toBeVisible();
  const xml = (await download(page, 'Download MusicXML')).bytes.toString();
  for (const tag of ['fermata', 'caesura', 'up-bow', 'fingering', 'dynamics', 'slur', 'wedge'])
    expect(xml).toContain(`<${tag}`);
  expect((await download(page, 'Download PDF')).bytes.length).toBeGreaterThan(5000);
});

test('keeps changes after a refresh, with their history', async ({ page }) => {
  await reachEditor(page);
  await score(page).press('ArrowRight');
  await score(page).press('ArrowUp');
  await score(page).press('ArrowUp');
  await saved(page);
  await page.reload();
  await expect(changes(page)).toHaveText('2 changes');
  await button(page, 'Undo').click();
  await expect(changes(page)).toHaveText('1 change');
});

test('keeps separate changes for each difficulty', async ({ page }) => {
  await reachEditor(page);
  await score(page).press('ArrowRight');
  await score(page).press('Delete');
  await page.getByRole('radio', { name: 'Expert' }).check({ force: true });
  await expect(changes(page)).toHaveText('No changes yet');
  await page.getByRole('radio', { name: 'Beginner' }).check({ force: true });
  await expect(changes(page)).toHaveText('1 change');
});

test('resets to the generated score from review, and can undo that in Edit', async ({ page }) => {
  await reachEditor(page);
  await score(page).press('ArrowRight');
  await score(page).press('Delete');
  await toReview(page);
  await button(page, 'Reset score').click();
  await page.keyboard.press('Escape');
  await expect(page.getByText('1 change', { exact: true })).toBeVisible();
  await button(page, 'Reset score').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset score' }).click();
  await expect(page.getByText('As generated')).toBeVisible();
  // Undo belongs to Edit.
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);
  await page.getByRole('main').getByRole('link', { name: 'Edit', exact: true }).click();
  await button(page, 'Undo').click();
  await expect(changes(page)).toHaveText('1 change');
});

test('saves changes in the file', async ({ page }) => {
  await reachEditor(page);
  await score(page).press('ArrowRight');
  await score(page).press('Delete');
  const file = await download(page, SAVE_FILE);
  await openApp(page);
  await page
    .getByLabel('Open saved project')
    .setInputFiles({ name: file.name, mimeType: 'application/octet-stream', buffer: file.bytes });
  await expect(page.getByRole('heading', { level: 1, name: 'Practice northbound' })).toBeVisible();
  await toReview(page);
  await expect(page.getByText('1 change', { exact: true })).toBeVisible();
});

test('plays from the selected note with the original recording', async ({ page }) => {
  await reachEditor(page);
  await score(page).focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await page.getByRole('radio', { name: 'Original mix' }).check({ force: true });
  await button(page, 'Play from here').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await expect(page.getByTestId('measure')).toContainText('Measure 2');
  await expect(page.locator('.current-note').first()).toBeVisible();
});

test('shows a volume only for the sounds that are heard', async ({ page }) => {
  await reachEditor(page);
  const metronome = page.getByRole('slider', { name: 'Metronome volume' });
  await page.getByRole('radio', { name: 'Metronome only' }).check({ force: true });
  await expect(metronome).toBeVisible();
  await page.getByRole('radio', { name: 'No backing' }).check({ force: true });
  await expect(metronome).toHaveCount(0);
  await expect(page.getByRole('slider', { name: 'Violin volume' })).toBeVisible();
});

test('renames the song without losing the selection, changes or playback', async ({ page }) => {
  await reachEditor(page);
  await score(page).press('ArrowRight');
  await score(page).press('ArrowUp');
  await button(page, 'Play').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await button(page, 'Rename northbound').click();
  const name = page.getByLabel('Song name');
  await name.fill('Slow version');
  await name.press('ControlOrMeta+z');
  await name.fill('Slow version');
  await name.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Edit Slow version' })).toBeVisible();
  await expect(button(page, 'Rename Slow version')).toBeFocused();
  await expect(button(page, 'Pause')).toBeVisible();
  await expect(panel(page)).toContainText('A4');
  await expect(changes(page)).toHaveText('1 change');
  await saved(page);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Edit Slow version' })).toBeVisible();
  await expect(changes(page)).toHaveText('1 change');
});

test('works by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'Needs a touch screen');
  await reachReview(page);
  await page.getByRole('link', { name: 'Edit', exact: true }).first().tap();
  await page.locator('.vf-note').first().waitFor();
  const { x, y } = await note(page, 2);
  await page.touchscreen.tap(x, y);
  await expect(panel(page)).toContainText('B4');
  await button(page, 'Higher').tap();
  await expect(panel(page)).toContainText('C5');
});

test('shows every empty measure, so notes can be added there', async ({ page }) => {
  await reachEditor(page);
  await score(page).focus();
  // Empties measures 5 and 6, which a printed score would join into one long rest.
  for (let i = 0; i < 17; i++) await page.keyboard.press('ArrowRight');
  await expect(panel(page)).toContainText('Measure 5 · Beat 1');
  for (const measure of [5, 6]) {
    await button(page, 'Whole note').click();
    await score(page).press('Delete');
    await expect(panel(page)).toContainText(`Selected restMeasure ${measure} · Beat 1`);
    await expect(page.locator('.selected-note')).toHaveCount(1);
    await score(page).press('ArrowRight');
  }
  await score(page).press('ArrowLeft');
  await expect(panel(page)).toContainText('Measure 5');
  await expect(page.locator('.selected-note')).toHaveCount(1);
  const place = await page.locator('.selected-note .vf-note').boundingBox();
  await button(page, 'Add note').click();
  await page.mouse.click(place!.x + place!.width / 2, place!.y);
  await button(page, 'Select').click();
  await expect(panel(page)).toContainText('Selected noteMeasure 5');
});

test('adds repeats, endings and jumps, which reach the exports', async ({ page }) => {
  await reachEditor(page);
  await score(page).press('ArrowRight');
  await page.getByRole('tab', { name: 'Repeats' }).click();
  await button(page, 'Start repeat').click();
  await button(page, 'Sign (segno)').click();
  await expect(page.getByRole('button', { name: 'Adjust backing track' })).toBeHidden();
  const toNextMeasure = async (notes: number) => {
    await score(page).focus();
    for (let i = 0; i < notes; i++) await page.keyboard.press('ArrowRight');
  };
  await toNextMeasure(4);
  await button(page, 'First ending').click();
  await button(page, 'End repeat').click();
  await toNextMeasure(4);
  await button(page, 'Second ending').click();
  await button(page, 'Double bar').click();
  await button(page, 'D.S. al Fine: back to the sign, then play to Fine').click();
  await toNextMeasure(5);
  await button(page, 'Fine: the end, after going back').click();
  await button(page, 'Coda').click();
  for (const words of ['D.S. al Fine', 'Fine']) {
    await expect(page.locator('.score-view').getByText(words, { exact: true })).toBeVisible();
  }
  await page.reload();
  await expect(changes(page)).toHaveText('9 changes');
  await page.locator('.vf-note').first().waitFor();
  await toReview(page);
  const xml = (await download(page, 'Download MusicXML')).bytes.toString();
  for (const part of ['direction="forward"', 'direction="backward"', '<ending number="2"', '<segno/>', '<coda/>'])
    expect(xml).toContain(part);
  expect((await download(page, 'Download PDF')).bytes.length).toBeGreaterThan(5000);
});

test('rearranges the backing track to follow a repeat', async ({ page }) => {
  await reachEditor(page);
  await expect(page.getByTestId('playback-time')).toHaveText(/\/ 0:12$/);
  await score(page).press('ArrowRight');
  await page.getByRole('tab', { name: 'Repeats' }).click();
  await button(page, 'End repeat').click();
  await expect(page.getByTestId('playback-time')).toHaveText(/\/ 0:12$/);
  await button(page, 'Adjust backing track').click();
  // The first measure is two seconds long and is now heard twice.
  await expect(page.getByTestId('playback-time')).toHaveText(/\/ 0:14$/);
  await page.getByRole('slider', { name: 'Position' }).fill('3');
  await expect(page.getByTestId('measure')).toContainText('Measure 1 of 6 · Beat 3');

  await toReview(page);
  const seconds = async () => ((await download(page, 'Cleaned backing WAV')).bytes.length - 44) / 4 / 44100;
  expect(await seconds()).toBeCloseTo(14, 0);
  await page.reload();
  await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
  await page.getByRole('switch', { name: 'Match backing to score' }).click();
  await expect(page.getByTestId('playback-time')).toHaveText(/\/ 0:12$/);
});

test('fits the difficulty, changes and zoom, on one row if the editor is wide enough', async ({ page }) => {
  await reachEditor(page);
  const middle = async (selector: string) => {
    const box = (await page.locator(`.editor__options ${selector}`).boundingBox())!;
    return Math.round(box.y + box.height / 2);
  };
  for (const [width, rows] of [
    [1280, 1],
    [1020, 2],
    [834, 2],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const tops = async () => [await middle('.choice'), await middle('.change-status'), await middle('.zoom')];
    await expect.poll(async () => new Set(await tops()).size, { message: `${width} pixels wide` }).toBe(rows);
    const [, changesAt, zoomAt] = await tops();
    expect(changesAt).toBe(zoomAt);
  }
});

test('keeps the selection when the window changes size', async ({ page }) => {
  await reachEditor(page);
  await score(page).press('ArrowRight');
  await page.getByRole('tab', { name: 'Symbols' }).click();
  await expect(panel(page)).toContainText('Selected note');
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: height + 500 });
  await page.waitForTimeout(300);
  await expect(page.getByRole('tab', { name: 'Symbols', selected: true })).toBeVisible();
  await page.setViewportSize({ width: width - 60, height });
  await page.waitForTimeout(300);
  await expect(panel(page)).toContainText('Selected note');
  await expect(page.locator('.selected-note')).toHaveCount(1);
});

test('has speed, repeat and the beat marker while editing too', async ({ page }) => {
  await reachEditor(page);
  await page.getByRole('switch', { name: 'Beat marker' }).click();
  await page.getByRole('button', { name: 'Slower' }).click();
  await page.getByRole('radio', { name: 'Section' }).check({ force: true });
  await expect(page.getByTestId('section-mark').first()).toBeAttached();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('Repeating measures 1–4')).toBeVisible();
  await expect(page.locator('.current-note').first()).toBeVisible();
  await expect(page.getByTestId('beat-marker')).toHaveCount(0);
  // Both settings belong to the song, so Practice has them as well.
  await page.getByRole('navigation', { name: 'Workflow' }).getByRole('link', { name: 'Practice' }).click();
  await expect(page.getByRole('switch', { name: 'Beat marker' })).not.toBeChecked();
  await expect(page.getByRole('radio', { name: /^Original ·/ })).not.toBeChecked();
});
