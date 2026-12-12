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
  await page.getByRole('main').getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Practice northbound' })).toBeVisible();
}

/** From any page of the open song. */
export async function toReview(page: Page) {
  await page.getByRole('navigation', { name: 'Workflow' }).getByRole('link', { name: 'Review & export' }).click();
  await expect(page.getByText('Ready to export')).toBeVisible();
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
  await page.getByRole('navigation', { name: 'Workflow' }).getByRole('link', { name: 'Edit', exact: true }).click();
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

/** How the recordings of every song are kept in the browser: 'wav' or 'opus', and their size. */
export const keptRecordings = (page: Page) =>
  page.evaluate(async () => {
    const store = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('counterpart', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    type Kept = {
      original?: ArrayBuffer;
      backing?: ArrayBuffer;
      opus?: { original?: ArrayBuffer; backing?: ArrayBuffer };
    };
    const all = await new Promise<Kept[]>((resolve) => {
      const request = store.transaction('audio').objectStore('audio').getAll();
      request.onsuccess = () => resolve(request.result);
    });
    store.close();
    return all.flatMap((song) =>
      (['original', 'backing'] as const).flatMap((kind) => [
        ...(song[kind] ? [{ kind, format: 'wav', bytes: song[kind].byteLength }] : []),
        ...(song.opus?.[kind] ? [{ kind, format: 'opus', bytes: song.opus[kind].byteLength }] : []),
      ]),
    );
  });

/** Whether songs stay WAV in this browser: WebKit on a Mac weakens the bass, but WebKit on Linux, as on GitHub, doesn't. */
export const keepsWav = (browserName: string) => browserName === 'webkit' && process.platform === 'darwin';

/** Waits until the recordings of the only song are compressed. Safari keeps WAV, as its encoder weakens the bass. */
export async function shrunk(page: Page, browserName: string, timeout = 20_000) {
  const format = keepsWav(browserName) ? 'wav' : 'opus';
  // Long enough for Safari to have compressed them, if it were going to.
  if (format === 'wav') await page.waitForTimeout(3000);
  await expect
    .poll(async () => (await keptRecordings(page)).map((r) => `${r.kind} ${r.format}`), { timeout })
    .toEqual([`original ${format}`, `backing ${format}`]);
}

/** How alike two 16-bit stereo WAV files are with no shift in time: 1 when they are the same. */
export function likeness(a: Buffer, b: Buffer) {
  if (Math.abs(a.length - b.length) > 8) return 0;
  let [aa, bb, ab] = [0, 0, 0];
  for (let i = 44; i + 1 < Math.min(a.length, b.length); i += 2) {
    const [x, y] = [a.readInt16LE(i), b.readInt16LE(i)];
    aa += x * x;
    bb += y * y;
    ab += x * y;
  }
  return ab / Math.sqrt(aa * bb);
}
