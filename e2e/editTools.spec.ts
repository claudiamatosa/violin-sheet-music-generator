import { button, changes, note, panel, score } from './editor';
import { download, reachEditor, toReview } from './helpers';
import { expect, type Page, test } from './test';

const isOn = (page: Page, name: string) => expect(button(page, name)).toHaveAttribute('aria-pressed', 'true');
const isOff = (page: Page, name: string) => expect(button(page, name)).toHaveAttribute('aria-pressed', 'false');
const choose = async (page: Page, count = 1) => {
  await score(page).focus();
  for (let i = 0; i < count; i++) await page.keyboard.press('ArrowRight');
};

test('changes length, dot and accidental from the toolbar', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  for (const name of ['Half note', 'Eighth note', 'Sixteenth note', 'Whole note', 'Quarter note']) {
    await button(page, name).click();
    await expect(panel(page)).toContainText(name);
    await isOn(page, name);
  }
  await button(page, 'Dotted').click();
  await expect(panel(page)).toContainText('Dotted quarter note');
  await button(page, 'Dotted').click();
  for (const [name, pitch] of [
    ['Sharp', 'G♯4'],
    ['Flat', 'G♭4'],
    ['Natural', 'G4'],
  ]) {
    await button(page, name).click();
    await expect(panel(page)).toContainText(pitch);
  }
});

test('ties two notes of the same pitch', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  await expect(button(page, 'Tie to next note')).toBeDisabled();
  await score(page).press('ArrowUp');
  await button(page, 'Tie to next note').click();
  await isOn(page, 'Tie to next note');
  await expect(page.locator('.vf-tie, .vf-stavetie').first()).toBeAttached();
});

test('does everything dragging can do with the panel’s buttons', async ({ page }) => {
  await reachEditor(page);
  await choose(page, 2);
  await expect(panel(page)).toContainText('A4');
  await button(page, 'Lower').click();
  await expect(panel(page)).toContainText('G4');
  await button(page, 'Shorter').click();
  await expect(panel(page)).toContainText('Dotted eighth note');
  await button(page, 'Longer').click();
  await expect(panel(page)).toContainText('Quarter note');
  await button(page, 'Later').click();
  await expect(panel(page)).toContainText('Beat 2.5');
  await button(page, 'Earlier').click();
  await expect(panel(page)).toContainText('Measure 1 · Beat 2');
  await panel(page).getByRole('button', { name: 'Delete' }).click();
  await expect(panel(page)).toContainText('Selected rest');
  await expect(page.getByText('The note is now a rest')).toBeVisible();
  await panel(page).getByRole('button', { name: 'Add note' }).click();
  await isOn(page, 'Add note');
});

test('adds and removes every symbol', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  await page.getByRole('tab', { name: 'Symbols' }).click();
  const tools = panel(page).locator('.editor-tool[aria-pressed]');
  const names = await tools.evaluateAll((all) => all.map((tool) => tool.ariaLabel!));
  expect(names).toHaveLength(25);
  for (const name of names) {
    await button(page, name).click();
    await isOn(page, name);
    await button(page, name).click();
    await isOff(page, name);
  }
  // Each of these takes the place of the other.
  for (const [first, second] of [
    ['Down bow', 'Up bow'],
    ['Pluck', 'Bow again'],
    ['Breath', 'Break'],
    ['Soft', 'Loud'],
    ['First finger', 'Open string'],
    ['Getting louder', 'Getting softer'],
  ]) {
    await button(page, first).click();
    await button(page, second).click();
    await isOn(page, second);
    await isOff(page, first);
  }
});

test.describe('signs', () => {
  // The notation library also works out how to play the score, which the app doesn't use, and gives up on odd orders.
  test.use({ expectedErrors: /^RepetitionCalculator/ });

  test('adds and removes every sign', async ({ page }) => {
    await reachEditor(page);
    await choose(page);
    await page.getByRole('tab', { name: 'Repeats' }).click();
    const tools = panel(page).locator('.editor-tool[aria-pressed]');
    const names = await tools.evaluateAll((all) => all.map((tool) => tool.ariaLabel!));
    expect(names).toHaveLength(16);
    for (const name of names) {
      await button(page, name).click();
      await isOn(page, name);
      await button(page, name).click();
      await isOff(page, name);
    }
    await button(page, 'End repeat').click();
    await button(page, 'Closing bar').click();
    await isOff(page, 'End repeat');
  });
});

test('offers a rest only the symbols it can have', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  await score(page).press('Delete');
  await page.getByRole('tab', { name: 'Symbols' }).click();
  await expect(button(page, 'Staccato')).toBeDisabled();
  await expect(button(page, 'Sharp')).toBeDisabled();
  await button(page, 'Hold').click();
  await isOn(page, 'Hold');
});

test('changes tabs with the arrow keys', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  await page.getByRole('tab', { name: 'Details' }).focus();
  for (const name of ['Symbols', 'Repeats', 'Details']) {
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name, selected: true })).toBeFocused();
  }
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab', { name: 'Repeats', selected: true })).toBeFocused();
});

test('drags the end of a slur to another note', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  await page.getByRole('tab', { name: 'Symbols' }).click();
  await button(page, 'Slur').click();
  await expect(panel(page)).toContainText('Slur ends onMeasure 1 · Beat 2');
  const handle = (await page.getByTestId('span-handle').boundingBox())!;
  const to = await note(page, 3);
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x, handle.y, { steps: 5 });
  await page.mouse.up();
  await expect(panel(page)).toContainText('Slur ends onMeasure 1 · Beat 4');
  await button(page, 'End earlier').click();
  await expect(panel(page)).toContainText('Slur ends onMeasure 1 · Beat 3');
});

test('adds notes and rests of any length with the keyboard alone', async ({ page }) => {
  await reachEditor(page);
  await button(page, 'Add note').click();
  for (const name of ['Whole note', 'Half note', 'Eighth note', 'Sixteenth note', 'Quarter note', 'Dotted', 'Sharp']) {
    await button(page, name).click();
    await expect(page.locator('.score-draft').first()).toBeVisible();
  }
  await button(page, 'Dotted').click();
  await score(page).focus();
  for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Enter', 'Space'])
    await page.keyboard.press(key);
  await expect(changes(page)).toHaveText('2 changes');
  await page.keyboard.press('Escape');
  await isOn(page, 'Select');
  // Drafts start on the middle line.
  await expect(panel(page)).toContainText('B♯4');

  await button(page, 'Add rest').click();
  for (const name of ['Whole rest', 'Half rest', 'Eighth rest', 'Sixteenth rest', 'Quarter rest', 'Dotted']) {
    await button(page, name).click();
    await expect(page.locator('.score-draft').first()).toBeVisible();
  }
  await score(page).press('Enter');
  await expect(changes(page)).toHaveText('3 changes');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(panel(page)).toContainText('Selected rest');
});

test('undoes and redoes with every usual shortcut', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  await score(page).press('Alt+ArrowRight');
  await expect(changes(page)).toHaveText('1 change');
  for (const redo of ['ControlOrMeta+Shift+z', 'ControlOrMeta+y']) {
    await page.keyboard.press('ControlOrMeta+z');
    await expect(changes(page)).toHaveText('No changes yet');
    await expect(button(page, 'Undo')).toBeDisabled();
    await page.keyboard.press(redo);
    await expect(changes(page)).toHaveText('1 change');
    await expect(button(page, 'Redo')).toBeDisabled();
  }
});

test('stays inside the score and the violin’s range', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowDown');
  await expect(panel(page)).toContainText('G3');
  await page.keyboard.press('Alt+ArrowLeft');
  await expect(panel(page)).toContainText('Measure 1 · Beat 1');
  for (let i = 0; i < 35; i++) await page.keyboard.press('ArrowUp');
  await expect(panel(page)).toContainText('E7');
  for (let i = 0; i < 60; i++) await page.keyboard.press('ArrowRight');
  await expect(panel(page)).toContainText('Measure 6');
  await page.keyboard.press('Escape');
  await expect(panel(page)).toContainText('No note selected');
});

test('zooms the score and still finds the right note', async ({ page }) => {
  // Tall enough for the largest size above the playback bar.
  await page.setViewportSize({ width: 1280, height: 960 });
  await reachEditor(page);
  for (const size of ['125%', '150%', '175%']) {
    await button(page, 'Zoom in').click();
    await expect(page.getByText(size)).toBeVisible();
  }
  await expect(button(page, 'Zoom in')).toBeDisabled();
  await expect(async () => {
    const { x, y } = await note(page, 2);
    await page.mouse.click(x, y);
    await expect(panel(page)).toContainText('B4', { timeout: 500 });
  }).toPass();
  for (let i = 0; i < 4; i++) await button(page, 'Zoom out').click();
  await expect(button(page, 'Zoom out')).toBeDisabled();
});

test('plays jumps and a coda in the order they are written', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  await page.getByRole('tab', { name: 'Repeats' }).click();
  await button(page, 'To Coda: jump to the coda').click();
  await choose(page, 4);
  await expect(panel(page)).toContainText('Measure 2');
  await button(page, 'D.C. al Coda: back to the beginning, then jump to the coda').click();
  await choose(page, 4);
  await expect(panel(page)).toContainText('Measure 3');
  await button(page, 'Coda').click();
  await toReview(page);
  await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
  await page.getByRole('switch', { name: 'Match backing to score' }).click();
  // Measures 1, 2, 1 again, then 3 to the end: one measure, or two seconds, more than the recording.
  await expect(page.getByTestId('playback-time')).toHaveText(/\/ 0:14$/);
  await page.getByRole('slider', { name: 'Position' }).fill('4.5');
  await expect(page.getByTestId('measure')).toContainText('Measure 1 of');
  await page.getByRole('slider', { name: 'Position' }).fill('6.5');
  await expect(page.getByTestId('measure')).toContainText('Measure 3 of');
});

test('resets from the editor, and only after asking', async ({ page }) => {
  await reachEditor(page);
  await expect(button(page, 'Reset score')).toBeDisabled();
  await choose(page);
  await score(page).press('Delete');
  await button(page, 'Reset score').click();
  await page.getByRole('button', { name: 'Keep changes' }).click();
  await expect(changes(page)).toHaveText('1 change');
  await button(page, 'Reset score').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset score' }).click();
  await expect(changes(page)).toHaveText('No changes yet');
});

test('exports the notes as they were changed', async ({ page }) => {
  await reachEditor(page);
  await choose(page);
  await button(page, 'Sharp').click();
  await toReview(page);
  const xml = (await download(page, 'Download MusicXML')).bytes.toString();
  expect(xml).toContain('<pitch><step>G</step><alter>1</alter><octave>4</octave></pitch>');
});
