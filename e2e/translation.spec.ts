import { expect, type Page, test } from '@playwright/test';
import { chooseFile, fixture, type Scenario } from './helpers';

// The pseudo language wraps every translated message in ⟦ ⟧, so anything without it was hard-coded.
const openPseudo = (page: Page, scenario: Scenario = 'ok') => page.goto(`/?engine=${scenario}&lang=en-XA`);

/** Visible text and labels that did not come from a message. Names and song data are marked translate="no". */
const untranslated = (page: Page) =>
  page.evaluate(() => {
    const found = new Set<string>();
    const check = (text: string | null, element: Element, whole = text) => {
      if (!text || !/\p{L}{2}/u.test(text) || element.closest('[translate=no], script, style, svg')) return;
      if (!whole?.includes('⟦')) found.add(text.trim());
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode())
      check(
        walker.currentNode.textContent,
        walker.currentNode.parentElement!,
        walker.currentNode.parentElement!.textContent,
      );
    for (const element of document.querySelectorAll('[aria-label], [placeholder], [alt], [title]')) {
      for (const name of ['aria-label', 'placeholder', 'alt', 'title']) check(element.getAttribute(name), element);
    }
    return [...found];
  });

test('translates the import page', async ({ page }) => {
  await openPseudo(page);
  await page.getByRole('heading', { level: 1 }).waitFor();
  expect(await untranslated(page)).toEqual([]);
});

for (const scenario of ['slow', 'unsupported', 'download', 'no-melody', 'no-beat', 'failed'] as const) {
  test(`translates processing and the "${scenario}" outcome`, async ({ page }) => {
    await openPseudo(page, scenario);
    await page.locator('input[type=file][accept*=mp3]').setInputFiles(fixture('northbound.mp3'));
    await page.getByRole(scenario === 'slow' ? 'progressbar' : 'alert').waitFor();
    expect(await untranslated(page)).toEqual([]);
  });
}

test('translates file errors', async ({ page }) => {
  await openPseudo(page);
  await page.locator('input[type=file][accept*=mp3]').setInputFiles(fixture('notes.txt'));
  await page.getByRole('alert').waitFor();
  expect(await untranslated(page)).toEqual([]);
  await page.locator('input[type=file][accept*=counterpart]').setInputFiles(fixture('broken.counterpart'));
  await expect(page.getByRole('alert')).toHaveCount(1);
  expect(await untranslated(page)).toEqual([]);
});

test('translates every page of a song', async ({ page, isMobile }) => {
  await openPseudo(page);
  await page.locator('input[type=file][accept*=mp3]').setInputFiles(fixture('northbound.mp3'));
  await page.waitForURL(/review/);
  await page.locator('.score-view svg').first().waitFor();
  expect(await untranslated(page)).toEqual([]);
  await page.locator('a[href$="/practice"]').first().click();
  await page.waitForURL(/practice/);
  expect(await untranslated(page)).toEqual([]);
  await page.locator('.workflow a[href$="/edit"]').click();
  await page.waitForURL(/edit/);
  if (!isMobile) {
    await page.locator('.vf-note').first().waitFor();
    expect(await untranslated(page)).toEqual([]);
    await page.getByRole('application').press('ArrowRight');
    expect(await untranslated(page)).toEqual([]);
    await page.getByRole('tab').last().click();
  }
  expect(await untranslated(page)).toEqual([]);
  await page.locator('a[href$="/songs"]').click();
  await page.locator('.song-row').waitFor();
  expect(await untranslated(page)).toEqual([]);
});

test('tells the browser which language the page is in', async ({ page }) => {
  await openPseudo(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-XA');
  await page.goto('/?engine=ok&lang=en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('falls back to English for a language we do not have', async ({ browser }) => {
  const page = await (await browser.newContext({ locale: 'is-IS' })).newPage();
  await page.goto('http://127.0.0.1:4179/?engine=ok');
  await expect(page.getByRole('heading', { level: 1, name: 'From audio to violin score' })).toBeVisible();
  await chooseFile(page);
  await expect(page.getByText('Ready to export')).toBeVisible();
});
