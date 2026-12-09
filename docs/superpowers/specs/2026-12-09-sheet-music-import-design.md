# Starting a song from sheet music

## Why

The beginner violinist persona (Maya, on the Figma "Personas" page) practises from sheet music, often a file from a teacher. Today every song starts from a recording. This adds a second start: a sheet-music file becomes a song with a written violin part, a piano backing when the music has a piano part, and a metronome.

## Scope

This change builds the MusicXML path. PDFs and pictures need homr-web, the browser port of homr, and come later through the same path: homr-web will turn a page into MusicXML.

- **Goals:** one drop zone that takes a recording or a MusicXML file (`.musicxml`, `.xml`, `.mxl`); a song that keeps the score exactly as written; review (E8), no piano part (E9) and metronome practice (J4) as designed in Figma; a "No music found" error.
- **Non-goals:** PDFs and pictures (D1 to D3 in Figma), tempo changes in practice, reading lyrics, chord symbols or more than one violin part.
- **Anti-goals:** re-rounding rhythms or simplifying notes that a teacher wrote on purpose.

## Approaches

1. **Keep the written score (chosen).** A sheet-music song stores the score as read, with no recording and no difficulty levels. Edits go through `edit.ts` as now.
2. **Convert to sung notes and a beat grid**, then reuse `makeScore`. Rejected: it rounds rhythms again and simplifies for Beginner, which changes the teacher's music.

The user chose 1 on 9 December 2026. The app isn't in production yet.

## Design

### The song

`Project` gains `sheet?: Score`: the violin part as read. When it is there:

- `melody` is empty, and `useWrittenProject` uses `sheet` in place of `makeScore(melody, grid, difficulty)`. Changes are kept under the current difficulty setting, which nobody can change for these songs.
- `grid` has evenly spaced beats from the tempo and time signature, so `perform`, clicks and positions work unchanged.
- `original` is missing. `Project.original` and `Project.backing` become optional.
- `backing` is the piano part, rendered once when the file is read, at the app's sample rate, with a simple piano sound in `render.ts`. With no piano part there is no backing.
- `duration` covers every measure, plus two seconds to let the last notes ring.

Songs from recordings are unchanged.

### Reading MusicXML (`src/core/score/readMusicXml.ts`)

- Takes the file's bytes. `.mxl` is unzipped with fflate, following `META-INF/container.xml`.
- Never trusts the file: refuses files over 20 MB, any `<!DOCTYPE` with entities, more than 20,000 notes or 3,000 measures. It parses with `DOMParser`, which loads nothing from outside.
- **Violin part:** the part named like a violin, or else the first part that isn't a piano, or else the first part. Only the top note of chords, and only the first voice of the first staff.
- **Piano part:** a part named like a piano or keyboard, or with two staves. Every note in it, chords and both hands.
- Positions are in sixteenths from the first bar line, as in `Score`. Lengths that don't fall on a sixteenth (triplets) round to the nearest one, at least one sixteenth, and never overlap the next note. A short first measure (a pickup) is padded to a full one.
- Keeps the key, time signature (`beatsPerBar` counted in quarter notes), tempo (96 if missing), ties, fingering, dynamics, staccato, accent, tenuto, fermata (as a hold), up-bow and down-bow, repeat bar lines, first and second endings, and the final bar line.
- With no notes in the chosen part, it fails with the new reason `no-music`.

### Saving and opening

- `readDetails.ts` checks and copies `sheet`: every note, rest and sign, the key, the time signature, the tempo and the number of measures. `melody` may be empty only when `sheet` is there.
- `.counterpoint` files: `original.wav` and `backing.wav` become optional. `VERSION` goes from 2 to 3. Version 2 files still open; a test opens one.
- The browser library stores whichever recordings a song has.

### Screens (as in Figma)

In Figma, B "New song" is the shared choice of file (B1), C "Make a score" the recording path, D "Read sheet music" the PDF path, E review, F to I editing and J practice.

- **New song (B1):** the new title, intro, badge and drop zone text, from Figma; the formats line centred, with sheet music on its own line. The drop zone takes recordings and MusicXML. The sidebar step is "Import". Until PDFs work, the formats line lists only the sheet-music formats the app can read, so it differs from Figma there.
- **A MusicXML file** opens straight on review, with no processing page.
- **Review (E8):** no difficulty choice; the intro "Check the violin part against the page, then practise or export it."; the backing panel has no "Original mix" switch, and says the backing is the piano part; "As read" in place of "As generated"; "Violin part, as written" under the score.
- **No piano part (E9):** the second panel is "Metronome", saying there is no piano part, with only "Metronome only" to export.
- **Practice (J4):** no difficulty badge; accompaniment choices leave out "Original mix", and the backing choices when there is no piano part. A song opens with "Backing + metronome", or "Metronome only" with no piano part.
- **Edit:** no difficulty choice for these songs.
- **Errors:** "We couldn't find any music" (`failure.no-music`), with "Choose another file".

## Testing

- Unit tests for the reader (parts, chords, pickups, triplets, ties, keys, repeats, `.mxl`, refusals), the piano sound, `readDetails` (good and bad `sheet`), `.counterpoint` version 2 and 3, the library without recordings, and every changed component.
- End-to-end: import the "Ode to Joy" fixture for violin and piano, check review, practice and export; import a violin-only file and check E9; import a broken file and check the error. `e2e/quality.spec.ts` gains the new screens.

## Left to the builder

The piano sound's timbre, the names of internal helpers, and how each component hides what sheet-music songs don't have.
