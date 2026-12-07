import { type MessageFormatElement, parse, TYPE } from '@formatjs/icu-messageformat-parser';

const ACCENTS: Record<string, string> = {
  a: 'á',
  e: 'é',
  i: 'í',
  o: 'ó',
  u: 'ú',
  A: 'Á',
  E: 'É',
  I: 'Í',
  O: 'Ó',
  U: 'Ú',
  c: 'ç',
  n: 'ñ',
};

/** A pretend language: longer, accented and bracketed, to expose hard-coded text and tight layouts. */
export function pseudoTranslate(messages: Record<string, string>): Record<string, MessageFormatElement[]> {
  const accent = (elements: MessageFormatElement[]): MessageFormatElement[] =>
    elements.map((element) => {
      if (element.type === TYPE.literal)
        return { ...element, value: element.value.replace(/[a-z]/gi, (c) => ACCENTS[c] ?? c) };
      if (element.type === TYPE.plural || element.type === TYPE.select) {
        const options = Object.entries(element.options).map(([name, option]) => [
          name,
          { ...option, value: accent(option.value) },
        ]);
        return { ...element, options: Object.fromEntries(options) };
      }
      return element;
    });
  const literal = (value: string): MessageFormatElement => ({ type: TYPE.literal, value });
  return Object.fromEntries(
    Object.entries(messages).map(([id, text]) => [
      id,
      [literal('⟦'), ...accent(parse(text)), literal(`${'·'.repeat(Math.ceil(text.length / 5))}⟧`)],
    ]),
  );
}
