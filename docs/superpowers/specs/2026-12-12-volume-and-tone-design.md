# Volume and tone in practice and edit

**Goal:** while playing along, set how loud each sound is and how warm or bright the violin sounds, with the same controls on the practice and edit pages.

**Not included:** other instruments, changes of key or tuning, and changes to exported audio or the player on the review page.

## Approaches

- **A new "Sound" panel below Accompaniment (chosen).** Everything about sound is in one place, and the sliders match the Speed panel. It adds a panel to a long column.
- **Inside the Accompaniment panel.** No extra panel, but the violin controls would sit under a heading about what plays alongside the violin.
- **Behind a button in the playback bar.** Quick to reach, but hidden until opened, and it needs a new pop-up component.

## What the panel shows

| Slider                                         | Shown                         | Range                                       | At first |
| ---------------------------------------------- | ----------------------------- | ------------------------------------------- | -------- |
| Violin volume                                  | always                        | 0 to 100%, in steps of 5                    | 100%     |
| Violin tone                                    | always                        | 5 steps warmer, "Natural", 5 steps brighter | Natural  |
| Original mix volume, or Cleaned backing volume | when that recording is chosen | 0 to 100%, in steps of 5                    | 70%      |
| Metronome volume                               | when the metronome is chosen  | 0 to 100%, in steps of 5                    | 80%      |

- Each slider has its name and value above it, and minus and plus buttons on either side.
- The original mix and the cleaned backing share one volume, so switching between them keeps the level.
- A change is heard immediately, without a break in the music. Choosing 0% mutes that sound.
- The settings are saved with the song. Songs without them sound as they do today.

## How it is built

- `PracticeSettings` gets two optional fields: `volumes` (violin, recording, metronome) and `tone`. `readDetails.ts` checks and copies both. The file version stays the same, as older apps ignore the new fields.
- `Player` gets a tone for the violin track: a high-shelf filter between the source and the gain. Natural is 0 dB, which leaves the sound unchanged. The brightest setting must not distort at the starting volumes. All sounds meet in one limiter, which turns down only the moments that are louder than full volume.
- `useScorePlayback` reads the levels and tone from the settings instead of fixed numbers.
- The minus, slider and plus row in `SpeedPanel` becomes a component in `src/design-system`, used by both panels.
- `SoundPanel` goes in `src/app/components/playback`.

## Figma

The panel and the slider row are designed first, as components with cards, then added to the practice and edit screens on every device that shows the side panels.

## Tests

- Unit: the settings from files (valid, missing, out of range), the player levels and filter, the panel for each accompaniment, and the slider row.
- End to end: change the volume and tone during playback, reload and find them kept, and see the same values on both pages. The accessibility checks cover both screens.

## Left to the builder

The frequency and strength of the filter, and the exact wording.
