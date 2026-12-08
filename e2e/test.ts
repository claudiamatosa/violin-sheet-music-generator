import { test as base } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/** Failures that the page explains to the person. Tests check the explanation. */
const EXPLAINED = /^EngineError: /;

/** Playwright's test, which also fails if the page reports an error nobody expected, even when it looks fine. */
export const test = base.extend<{ expectedErrors: RegExp | undefined; watchErrors: undefined }>({
  expectedErrors: [undefined, { option: true }],
  watchErrors: [
    async ({ context, expectedErrors }, use) => {
      const errors: string[] = [];
      context.on('weberror', (error) => errors.push(String(error.error())));
      // Includes anything the security policy blocks.
      context.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await use(undefined);
      base.expect(errors.filter((text) => !EXPLAINED.test(text) && !expectedErrors?.test(text))).toEqual([]);
    },
    { auto: true },
  ],
});
