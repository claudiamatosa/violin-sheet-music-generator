# Counterpoint

Turns a sung song into a violin part and a backing track from a sound file. Everything runs in the browser, so songs are never uploaded and it's fully private.

Songs, changes and practice settings save by themselves in the browser, under the "Your songs" page. In addition, they can be saved to the user's computer as a `.counterpoint` file.

This is an experiment. Scores are drafts: pitch is usually good, rhythm is simplified and can be wrong.

## Technical purpose

This app was designed with Figma and implemented with the help of Claude Code, for the purpose of:

- Understanding how to keep Figma and an application in sync via design tokens, Storybook and instructions in AGENTS.
- Creating a browser-side application that handles complex logic only in the browser, so that it can be hosted in S3 or Github pages.

## Running

```sh
nvm use              # the Node version in .nvmrc
npm install          # also turns on the commit hook
npm run dev          # the app
npm run storybook    # the design kit
```

Making a score needs a recent Chrome or Edge with WebGPU. The first one downloads about 260 MB of models, which the browser keeps.

## Testing

```sh
npm run lint         # Biome: mistakes, accessibility and formatting
npm run format       # fixes what it can
npm test             # every module and component on its own
npm run coverage     # the same, showing what isn't tested
npm run e2e          # every flow in a browser, with a stand-in for the models
SONG=song.mp3 npm run e2e:real   # one real song through the real models, in Chrome
```

The first end-to-end run needs `npx playwright install chromium-headless-shell firefox webkit`. Every flow runs in Chrome at desktop, tablet and phone sizes, and the main ones in Firefox and WebKit (Safari) too. A test also fails if the page reports an error nobody expected.

Committing runs Biome on the staged files. If it stops a commit, `npm run format` fixes most problems.

## How the code is organised

`src/app` holds the routes, what pages share (`components` and `hooks`) and one folder per page, in the order people use them:

- `pages/songs` lists saved songs, to open, rename or delete.
- `pages/import` opens an audio file.
- `pages/processing` shows progress while the score is made.
- `pages/review` previews, compares and exports.
- `pages/edit` changes the notes and adds rests and symbols, on tablets and computers.
- `pages/practice` plays the written part and follows it.

`src/core` holds the logic, and never imports from `app`:

- `engine` separates the voice (HTDemucs), finds its notes (Basic Pitch) and the beats (Beat This!), in a worker.
- `score` turns notes into melody, rhythm and notation. `edit.ts` has every change the editor can make, and keeps measures full.
- `audio` decodes, plays and renders sound.
- `project` describes the open song and its undo history, saves songs in IndexedDB (`library.ts`), and reads and writes `.counterpoint` files.

`src/design-system`, `src/i18n` and `src/shared` hold the design kit, text and small helpers.

Components are grouped by what they are for, such as `actions`, `playback` or `score`, in three places: `src/design-system/components` for general ones, `src/app/components` for those used on several pages, and `pages/<page>/components` for those used on one page. Storybook uses the same groups. Each component has a separate folder with styles, tests and a story. `src/stories` has what stories need to run inside an open song, and a test that renders all of them. `npm run lint` enforces one component per file. Imports from other folders start with `@/`.

Addresses use `#` because GitHub Pages cannot redirect paths. Each song's pages include its ID, so refreshing opens the same song.

## Languages

All text is in `src/i18n/en.json`, in the standard ICU format. To add a language, translate that file, save it as, say, `pt.json`, and list it in `src/i18n/locales.ts`. In development, `?lang=en-XA` shows a pretend language that makes untranslated text stand out; the end-to-end tests use it too.

## Design tokens

This is an experiment on using a design system shared between Figma and Claude code, that keep both sides updated.

`src/design-system/tokens/figma-tokens.json` is exported from the [Figma design kit](https://www.figma.com/design/mEZY3Lw81M4LoEaHYtHRYm), and `npm run tokens` turns it into CSS variables for the app and Storybook. Change tokens in Figma, not in the CSS. Exporting is a manual step for now. `AGENTS.md` explains how components are kept in sync.

## Deploy

Pushing to `main` runs the unit tests and the Playwright tests. If both succeed, the app is deployed to GitHub Pages, with Storybook at `/storybook`. In the repository settings, set Pages to deploy from GitHub Actions.

Firefox and Safari are tested as well, without holding back a deployment.

## Security

- The page can only load and contact files from the same site. `vite.config.ts` adds that policy when building.
- `.counterpoint` files can come from anyone, so `readDetails.ts` checks every value before using it.
- The audio models are fixed to exact versions, and checked against their fingerprints after downloading.

## Licence

[MIT](LICENSE). The build lists the licences of everything it includes in `licenses.md`.
