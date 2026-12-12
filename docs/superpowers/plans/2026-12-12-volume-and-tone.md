# Volume and tone implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Set the volume of each sound and the tone of the violin, on the practice and edit pages.

**Architecture:** Two optional song settings hold the volumes and the tone. `useScorePlayback` turns them into levels and a filter strength for `Player`, which changes both during playback. A `SoundPanel` shared by both pages edits them.

**Tech Stack:** React, TypeScript, Web Audio, Vitest, Playwright, Storybook, Figma.

**Spec:** `docs/superpowers/specs/2026-12-12-volume-and-tone-design.md`

## Global constraints

- Follow `AGENTS.md`: text in `src/i18n/en.json`, a story for every component, Figma and code in sync.
- Volumes are whole percentages, 0 to 100, in steps of 5. At first: violin 100, recording 70, metronome 80.
- Tone is a whole number from -5 (warmest) to 5 (brightest). 0 is "Natural", and leaves the sound unchanged.
- `VERSION` in `practiceFile.ts` stays the same. Audio exports and the review player stay the same.
- Work on the branch `volume-and-tone`. Ask before merging or pushing to `main`.

## Review focus

1. A sound at 0% when playback starts, then turned up: it joins in at the right place (Task 2).
2. A tone chosen before the first play, or kept through a change of speed: it still applies (Task 2).
3. A file with a volume of 500, -1 or "loud", or a tone of 99: it is refused, as other bad settings are (Task 1).
4. A song with only one saved volume: the others use their starting values (Tasks 1 and 4).
5. The brightest tone at full violin volume: the violin alone does not distort (Task 2).

---

### Task 1: Settings

**Files:** create `src/core/audio/sound.ts` and `sound.test.ts`; modify `src/core/project/types.ts`, `readDetails.ts`, `readDetails.test.ts`.

**Produces:**

```ts
// sound.ts
export interface Volumes { violin: number; recording: number; metronome: number }
export const VOLUMES: Volumes; // { violin: 100, recording: 70, metronome: 80 }
export const WARMEST = -5;
export const BRIGHTEST = 5;
export const toneStrength: (tone: number) => number; // decibels
// PracticeSettings
volumes?: Partial<Volumes>;
tone?: number;
```

- [ ] **Step 1: Write failing tests.** `toneStrength(0)` is 0, `toneStrength(-5)` is -12, `toneStrength(5)` is 6, and each side is linear. In `readDetails.test.ts`, add `volumes: { violin: 55 }, tone: -2` to the full song, leave both out in "opens songs that were never edited", and add refused cases: volume 500, -1, 52.5 and "loud"; `volumes` as a list; tone 99 and 0.5. An unknown sound in `volumes` is left out.
- [ ] **Step 2:** Run `npx vitest run src/core/audio/sound.test.ts src/core/project/readDetails.test.ts`. The new tests fail.
- [ ] **Step 3:** Implement. In `readDetails`, copy only the three known names, each with `whole(value, 0, 100)`, and `tone` with `whole(value, WARMEST, BRIGHTEST)`.
- [ ] **Step 4:** Run them again: all pass. Commit "Keep volumes and a tone with each song".

### Task 2: Player

**Files:** modify `src/core/audio/player.ts`, `usePlayback.ts`, `src/test/fakeAudio.ts` and their tests.

**Consumes:** `toneStrength`, `BRIGHTEST`.

**Produces:** `Player.setTones(tones: Record<string, number>): void`, in decibels for each track, and a `tones?: Record<string, number>` option in `usePlayback`.

A track named in `tones` gets a `BiquadFilterNode` (`type: 'highshelf'`, `frequency: 1500`) between the source and the gain node. Other tracks get none. Changes use `setTargetAtTime(value, now, 0.02)`, as the levels do. `close()` clears the filters.

- [ ] **Step 1: Write failing tests.** Record filters in `fakeAudio` as `filters: { strength: number }[]`. Test that:
  - `setTones({ violin: -12 })` before `play()` gives one filter at -12, and none for `backing`
  - `setTones({ violin: 6 })` during playback changes the filter without adding a source
  - the filter stays at 6 after `setSpeed(0.5)`
  - a track at level 0 when playback starts, then raised, joins in at the right place
  - the highest sample from `renderViolin` for a G3 to E6 scale, times `10 ** (toneStrength(BRIGHTEST) / 20)`, is below 0.9
- [ ] **Step 2:** Run `npx vitest run src/core/audio`. The filter tests fail.
- [ ] **Step 3:** Implement. In `usePlayback`, follow the `levelKey` effect, so a new player gets the tones too.
- [ ] **Step 4:** Run them again: all pass. Commit "Let the player change the tone of a track".

### Task 3: Figma

Load `figma:figma-use` first, and follow the cards and names already in the file.

- [ ] **Step 1:** Add a `Slider row` component to the General page, under Forms, with a card: name, value, minus button, slider, plus button.
- [ ] **Step 2:** Use it in the Speed panel without changing how that panel looks.
- [ ] **Step 3:** Add a `Sound panel` component to the page and section that has the Speed panel, with a card and one variant for each set of sliders: violin only, with recording, with metronome, and with both.
- [ ] **Step 4:** Place it below Accompaniment on every practice and edit screen that shows the side panels, and fix the layout around it. Check screenshots of each.

### Task 4: Panel

**Files:** create `src/design-system/components/forms/SliderRow/` and `src/app/components/playback/SoundPanel/` (component, CSS, story and test each); modify `SpeedPanel.tsx` and its CSS, `useScorePlayback.ts`, `PracticePage.tsx`, `EditorWorkspace.tsx`, `en.json` and the page tests.

**Produces:**

```ts
interface SliderRowProps {
  label: string;
  valueText: string; // for screen readers
  /** Shows the label and this value above the slider. Speed leaves it out, as it has its own heading. */
  shownValue?: string;
  less: string; // name of the minus button
  more: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}
export function SoundPanel(): JSX.Element;
```

**Text:**

| Key                                           | Text                                                      |
| --------------------------------------------- | --------------------------------------------------------- |
| `sound.title`                                 | Sound                                                     |
| `sound.hint`                                  | Adjust the volume and the violin tone.                    |
| `sound.volume`                                | {sound} volume                                            |
| `sound.violin`, `sound.metronome`             | Violin, Metronome                                         |
| `sound.percent`                               | {value, number}%                                          |
| `sound.quieter`, `sound.louder`               | {sound} quieter, {sound} louder                           |
| `sound.tone`                                  | Violin tone                                               |
| `sound.natural`, `sound.warm`, `sound.bright` | Natural, Warmer {steps, number}, Brighter {steps, number} |
| `sound.warmer`, `sound.brighter`              | Violin warmer, Violin brighter                            |

The recording uses the existing `track.original` and `track.backing` names.

- [ ] **Step 1: Write failing tests.**
  - `SliderRow`: the buttons change the value by one step, stop at each end, and are disabled there.
  - `SoundPanel`: the sliders shown for each of the five accompaniments. With `volumes: { violin: 55 }`, "Violin quieter" saves `{ volumes: { violin: 50 } }`, and "Metronome louder" saves `{ volumes: { violin: 55, metronome: 85 } }`. "Violin warmer" saves `{ tone: -1 }`. The original and the backing show the same saved recording volume.
  - `PracticePage`: the existing levels test still passes unchanged. Saved volumes of 50, 20 and 10 with "Backing + metronome" give gains of 0.5, 0.2 and 0.1 for violin, recording and metronome. A saved tone of 5 gives one filter at 6.
  - `EditPage`: the Sound panel is shown.
- [ ] **Step 2:** Run `npx vitest run src/app src/design-system`. The new tests fail.
- [ ] **Step 3:** Implement, with the panel below `AccompanimentPanel` on both pages. `SpeedPanel` uses `SliderRow`, and its tests pass unchanged.
- [ ] **Step 4:** Run `npx vitest run`: all pass. Compare the stories with the Figma components. Commit "Change the volume and the violin tone in practice and edit".

### Task 5: End to end and finish

**Files:** modify `e2e/practice.spec.ts`, `e2e/edit.spec.ts`, `BACKLOG.md`.

- [ ] **Step 1:** Practice test: while playing, set "Violin volume" to 40 and "Violin tone" to -3; "Pause" is still shown. After a reload, both values are kept, and the edit page shows the same ones (the edit page check is skipped on phones).
- [ ] **Step 2:** Edit test: "Metronome volume" appears when "Metronome only" is chosen, and goes when "No backing" is.
- [ ] **Step 3:** Listen in a real browser at both ends of the tone slider, and look at both pages on a phone, tablet and desktop. Adjust the filter if the difference is too faint or harsh.
- [ ] **Step 4:** Run `npm run format`, `npm run lint`, `npm run typecheck`, `npm test` and `npm run e2e`. Each exits with 0.
- [ ] **Step 5:** Take the task off `BACKLOG.md`, commit, and ask before merging.
