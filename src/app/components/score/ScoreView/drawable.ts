const WITH_BREAK = /<note>(?:(?!<\/note>).)*<caesura\/>(?:(?!<\/note>).)*<\/note>/g;
const SIGN =
  '<direction placement="above"><direction-type><words font-weight="bold">//</words></direction-type></direction>';

/** The drawing library leaves out breaks, so they are added as words. Exports keep the real symbol. */
export const drawable = (musicXml: string) => musicXml.replace(WITH_BREAK, (note) => note + SIGN);
