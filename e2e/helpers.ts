import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

export const fixture = (name: string) => `e2e/fixtures/${name}`;

/** How the stand-in for the audio models should behave. See src/core/engine/e2eEngine.ts. */
export type Scenario = 'ok' | 'slow' | 'unsupported' | 'download' | 'no-melody' | 'no-beat' | 'failed';

export const openApp = (page: Page, scenario: Scenario = 'ok') => page.goto(`/?engine=${scenario}`);
/** Opens the app as a browser without WebGPU would see it. */
export const openWithoutGpu = (page: Page, scenario: Scenario = 'ok') => page.goto(`/?engine=${scenario}&gpu=none`);

/** How the stand-in for homr-web should behave. See src/core/sheet/e2eSheetReader.ts. */
export type SheetScenario = 'ok' | 'slow' | 'hard' | 'no-music' | 'unreadable' | 'too-large' | 'download';
export const openForSheet = (page: Page, scenario: SheetScenario = 'ok') => page.goto(`/?sheet=${scenario}`);

export const chooseFile = (page: Page, name = 'northbound.mp3') =>
  page.getByLabel('Choose a file').setInputFiles(fixture(name));

export async function reachReview(page: Page) {
  await openApp(page);
  await chooseFile(page);
  await expect(page.getByRole('heading', { level: 1, name: 'northbound' })).toBeVisible();
  await expect(page.getByText('Ready to export')).toBeVisible();
  // The buttons below the score move when it is drawn, and a click at that moment can miss.
  await page.locator('.vf-note').first().waitFor();
}

export async function reachPractice(page: Page) {
  await reachReview(page);
  await page.getByRole('main').getByRole('link', { name: 'Practice score' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Practice northbound' })).toBeVisible();
}

/** Review of a song read from sheet music, with its score drawn. */
export async function reachSheetReview(page: Page, name = 'ode-to-joy.musicxml') {
  await openApp(page);
  await chooseFile(page, name);
  await expect(page.getByRole('heading', { level: 1, name: 'Ode to Joy' })).toBeVisible();
  await page.locator('.vf-note').first().waitFor();
}

/** The editor, on screens big enough for it. */
export async function reachEditor(page: Page) {
  await reachReview(page);
  await page.getByRole('navigation', { name: 'Workflow' }).getByRole('link', { name: 'Edit score' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Edit northbound' })).toBeVisible();
  await page.locator('.vf-note').first().waitFor();
}

/** From the menu, which is on every page. */
export const toSongs = (page: Page) =>
  page.getByRole('complementary').getByRole('link', { name: 'Your songs' }).click();

export const saved = (page: Page) => expect(page.getByText('Saved in this browser').first()).toBeVisible();

export async function download(page: Page, button: string | RegExp) {
  const started = page.waitForEvent('download');
  await page.getByRole('button', { name: button }).first().click();
  const file = await started;
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
}

/** The same button has a shorter name on phones. */
export const SAVE_FILE = /^Save (to computer|file)$/;

/**
 * Records the text of matching elements, or the value of one attribute, whenever the page changes. For things that are
 * on screen for a moment only, which a test on a busy computer can miss. Returns how to read the list, in order.
 */
export async function recordText(page: Page, selector: string, attribute?: string) {
  await page.evaluate(
    ([selector, attribute]) => {
      const seen: string[] = [];
      Object.assign(window, { seen });
      new MutationObserver(() => {
        for (const element of document.querySelectorAll(selector!)) {
          const text = (attribute ? element.getAttribute(attribute) : element.textContent) ?? '';
          if (seen.at(-1) !== text) seen.push(text);
        }
      }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    },
    [selector, attribute],
  );
  return () => page.evaluate(() => (window as unknown as { seen: string[] }).seen);
}
