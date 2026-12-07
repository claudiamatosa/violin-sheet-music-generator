import type { MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import english from './en.json';

export type MessageId = keyof typeof english;
export type Messages = Record<string, string> | Record<string, MessageFormatElement[]>;

/** To add a language, translate en.json and list it here. Each one loads only when needed. */
const TRANSLATIONS: Record<string, () => Promise<{ default: Record<string, string> }>> = {
  // pt: () => import('./pt.json'),
};

const PSEUDO = 'en-XA';
const pseudoAllowed = import.meta.env.DEV || import.meta.env.MODE === 'e2e';

/** The first language the reader prefers that we have, matching pt-BR to pt when needed. */
export function chooseLocale(preferred: readonly string[], available: readonly string[]) {
  for (const locale of preferred) {
    const parts = locale.split('-');
    for (let n = parts.length; n > 0; n--) {
      const match = available.find((a) => a.toLowerCase() === parts.slice(0, n).join('-').toLowerCase());
      if (match) return match;
    }
  }
  return 'en';
}

export async function loadLocale(): Promise<{ locale: string; messages: Messages }> {
  const asked = new URLSearchParams(location.search).get('lang');
  const available = ['en', ...Object.keys(TRANSLATIONS), ...(pseudoAllowed ? [PSEUDO] : [])];
  const locale = chooseLocale(asked ? [asked, ...navigator.languages] : navigator.languages, available);
  if (locale === PSEUDO) {
    const { pseudoTranslate } = await import('./pseudo');
    return { locale, messages: pseudoTranslate(english) };
  }
  const translation = await TRANSLATIONS[locale]?.().catch(() => undefined);
  // English fills any gaps in a translation.
  return { locale: translation ? locale : 'en', messages: { ...english, ...translation?.default } };
}
