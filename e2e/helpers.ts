import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

export const fixture = (name: string) => `e2e/fixtures/${name}`;

/** How the stand-in for the audio models should behave. See src/core/engine/e2eEngine.ts. */
export type Scenario = 'ok' | 'slow' | 'unsupported' | 'download' | 'no-melody' | 'no-beat' | 'failed';

export const openApp = (page: Page, scenario: Scenario = 'ok') => page.goto(`/?engine=${scenario}`);

export const chooseFile = (page: Page, name = 'northbound.mp3') =>
  page.getByLabel('Choose audio file').setInputFiles(fixture(name));

export async function reachReview(page: Page) {
  await openApp(page);
  await chooseFile(page);
  await expect(page.getByRole('heading', { level: 1, name: 'northbound' })).toBeVisible();
  await expect(page.getByText('Ready to export')).toBeVisible();
}

export async function reachPractice(page: Page) {
  await reachReview(page);
  await page.getByRole('link', { name: 'Open full score' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Practice northbound' })).toBeVisible();
}

/** The editor, on screens big enough for it. */
export async function reachEditor(page: Page) {
  await reachReview(page);
  await page.getByRole('navigation', { name: 'Workflow' }).getByRole('link', { name: 'Edit score' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Edit northbound' })).toBeVisible();
  await page.locator('.vf-note').first().waitFor();
}

export const saved = (page: Page) => expect(page.getByText('Saved in this browser').first()).toBeVisible();

export async function download(page: Page, button: string | RegExp) {
  const started = page.waitForEvent('download');
  await page.getByRole('button', { name: button }).first().click();
  const file = await started;
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
}

/** The same button has a shorter name on phones. */
export const SAVE_FILE = /^Save (to computer|file)$/;
