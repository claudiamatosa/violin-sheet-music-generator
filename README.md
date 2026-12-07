# Counterpart

Turns a sung song into a violin part and a backing track. Add an MP3, WAV, M4A, AAC, FLAC or OGG file, or find a song online. Everything runs in the browser; songs are never uploaded.

This is an experiment. Scores are drafts: pitch is usually good, rhythm is simplified and can be wrong.

## Technical purpose

This app was designed with Figma and implemented with the help of Claude Code, for the purpose of:

- Understanding how to keep Figma and an application in sync via design tokens, Storybook and instructions in AGENTS.
- Creating a browser-side application that handles complex logic only in the browser, so that it can be hosted in S3 or Github pages.

## Run it

```sh
npm install
npm run dev          # the app
npm run storybook    # the design kit
```

Making a score needs a recent Chrome or Edge with WebGPU. The first one downloads about 260 MB of models, which the browser keeps.

## Test it

```sh
npm run lint         # Biome: mistakes, accessibility and formatting
npm run format       # fixes what it can
npm test             # every module and component on its own
npm run coverage     # the same, showing what isn't tested
npm run e2e          # every flow in a browser, with a stand-in for the models
SONG=song.mp3 npm run e2e:real   # one real song through the real models, in Chrome
```

The first end-to-end run needs `npx playwright install chromium-headless-shell`.

## How the code is organised

`src/app` holds the routes, the page frame (`components`) and one folder per page, in the order people use them:

- `pages/import` finds or opens a song.
- `pages/processing` shows progress while the score is made.
- `pages/review` previews, compares and exports.
- `pages/practice` plays the written part and follows it.

`src/core` holds the logic, and never imports from `app`:

- `songs` searches Openverse and lists the suggestions.
- `engine` separates the voice (HTDemucs), finds its notes (Basic Pitch) and the beats (Beat This!), in a worker.
- `score` turns notes into melody, rhythm and notation.
- `audio` decodes, plays and renders sound.
- `project` describes the open song, and reads and writes `.counterpart` files.

`src/design-system`, `src/i18n` and `src/shared` hold the design kit, text and small helpers.

Each component has its own folder with its styles and, where useful, a story. `npm run lint` enforces one component per file. Imports from other folders start with `@/`.

Addresses use `#` because GitHub Pages cannot redirect paths.

## Languages

All text is in `src/i18n/en.json`, in the standard ICU format. To add a language, translate that file, save it as, say, `pt.json`, and list it in `src/i18n/locales.ts`. In development, `?lang=en-XA` shows a pretend language that makes untranslated text stand out; the end-to-end tests use it too.

## Design tokens

This is an experiment on using a design system shared between Figma and Claude code, that keep both sides updated.

`src/design-system/tokens/figma-tokens.json` is exported from the [Figma design kit](https://www.figma.com/design/mEZY3Lw81M4LoEaHYtHRYm), and `npm run tokens` turns it into CSS variables for the app and Storybook. Change tokens in Figma, not in the CSS. Exporting is a manual step for now. `AGENTS.md` explains how components are kept in sync.

## Deploy

Pushing to `main` tests and deploys the app to GitHub Pages, with Storybook at `/storybook`. In the repository settings, set Pages to deploy from GitHub Actions.
