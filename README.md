# Counterpart

Turns a sung song into a violin part and a backing track. Everything runs in the browser; songs are never uploaded.

This is an experiment. Scores are drafts: pitch is usually good, rhythm is simplified and can be wrong.

## Run it

```sh
npm install
npm run dev          # the app
npm run storybook    # the design kit
```

Making a score needs a recent Chrome or Edge with WebGPU. The first one downloads about 260 MB of models, which the browser keeps.

## Test it

```sh
npm run lint
npm test             # music, audio and file logic
npm run e2e          # every flow in a browser, with a stand-in for the models
SONG=song.mp3 npm run e2e:real   # one real song through the real models, in Chrome
```

The first end-to-end run needs `npx playwright install chromium-headless-shell`.

## How the code is organised

Folders follow what people do, in order:

- `import` finds or opens a song.
- `processing` separates the voice (HTDemucs), finds its notes (Basic Pitch) and the beats (Beat This!), in a worker.
- `review` previews, compares and exports.
- `practice` plays the written part and follows it.

They share `score` (melody, rhythm and notation), `audio`, `project` (the open song and `.counterpart` files), `i18n`, `design-system` and `app` (routes and page frame).

Each component has its own folder with its styles and, where useful, a story. `npm run lint` enforces one component per file. Imports from other folders start with `@/`.

Addresses use `#` because GitHub Pages cannot redirect paths.

## Languages

All text is in `src/i18n/en.json`, in the standard ICU format. To add a language, translate that file, save it as, say, `pt.json`, and list it in `src/i18n/locales.ts`. In development, `?lang=en-XA` shows a pretend language that makes untranslated text stand out; the end-to-end tests use it too.

## Design tokens

`src/design-system/tokens/figma-tokens.json` is exported from the [Figma design kit](https://www.figma.com/design/mEZY3Lw81M4LoEaHYtHRYm), and `npm run tokens` turns it into CSS variables for the app and Storybook. Change tokens in Figma, not in the CSS. Exporting is a manual step for now.

## Deploy

Pushing to `main` tests and deploys the app to GitHub Pages, with Storybook at `/storybook`. In the repository settings, set Pages to deploy from GitHub Actions.
