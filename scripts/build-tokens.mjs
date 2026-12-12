// Turns the tokens exported from Figma into CSS variables. Edit tokens in Figma, not here.
import { readFileSync, writeFileSync } from 'node:fs';

const { primitives, semantic, layout, text, wideText } = JSON.parse(
  readFileSync('src/design-system/tokens/figma-tokens.json', 'utf8'),
);
const slug = (name) =>
  name
    .replace('Concert Hall / ', '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
const WEIGHTS = { Regular: 400, Medium: 500, 'Semi Bold': 600, Bold: 700 };
const FONTS = { Inter: "'Inter Variable', sans-serif", 'Playfair Display': "'Playfair Display Variable', serif" };

const lines = [
  // Added to every text size, so that all text grows together on wide screens.
  '--text-larger: 0px;',
  ...Object.entries(primitives).map(([name, value]) => `--palette-${name}: ${value};`),
  ...Object.entries(semantic).map(([name, alias]) => `--${slug(name)}: var(--palette-${alias});`),
  ...Object.entries(layout).map(([name, value]) => `--${slug(name)}: ${value}px;`),
  ...text.flatMap(({ n, f, w, s, lh, ls }) => [
    `--type-${slug(n)}: ${WEIGHTS[w]} calc(${s / 16}rem + var(--text-larger))/${+(lh.value / s).toFixed(3)} ${FONTS[f]};`,
    `--tracking-${slug(n)}: ${+(ls.value / s).toFixed(3)}em;`,
  ]),
];
writeFileSync(
  'src/design-system/tokens/tokens.css',
  `/* Generated from figma-tokens.json by npm run tokens. */\n:root {\n${lines.map((l) => `  ${l}`).join('\n')}\n}\n\n@media (min-width: ${wideText.from}px) {\n  :root {\n    --text-larger: ${wideText.larger / 16}rem;\n  }\n}\n`,
);
