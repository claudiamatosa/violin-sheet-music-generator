import { renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import english from './en.json';
import { I18nProvider } from './I18nProvider';
import type { Messages } from './locales';
import { pseudoTranslate } from './pseudo';
import { keyName, useT } from './useT';

const translate = (locale = 'en', messages: Messages = english) =>
  renderHook(() => useT(), {
    wrapper: ({ children }) => (
      <I18nProvider locale={locale} messages={messages}>
        {children}
      </I18nProvider>
    ),
  }).result.current;

test('fills in values and plurals', () => {
  const t = translate();
  expect(t('practice.title', { title: 'hunter' })).toBe('Practice hunter');
  expect(t('score.measures', { count: 1 })).toBe('1 measure');
  expect(t('score.measures', { count: 79 })).toBe('79 measures');
});

test('names keys', () => {
  const t = translate();
  expect(keyName(t, { tonic: 3, minor: false, fifths: -3, scale: [] })).toBe('E♭ major');
  expect(keyName(t, { tonic: 9, minor: true, fifths: 0, scale: [] })).toBe('A minor');
});

test('tells the browser which language the page is in', () => {
  translate('en-XA');
  expect(document.documentElement.lang).toBe('en-XA');
});

test('the pretend language accents every form of a message but not its values', () => {
  const t = translate('en-XA', pseudoTranslate(english));
  expect(t('practice.title', { title: 'hunter' })).toMatch(/^⟦Práçtíçé hunter·+⟧$/);
  expect(t('score.measures', { count: 1 })).toMatch(/^⟦1 méásúré·+⟧$/);
  expect(t('score.measures', { count: 2 })).toMatch(/^⟦2 méásúrés·+⟧$/);
});
