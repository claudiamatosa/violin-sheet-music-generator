# Starting a song from sheet music: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a MusicXML file becomes a song with the violin part as written, a piano backing when there is a piano part, and a metronome.

**Architecture:** `readMusicXml` turns a file into a `Score` for the violin and timed notes for the piano. `sheetSong` makes a `Project` with `sheet` set, an even beat grid and a rendered piano backing. The store uses `sheet` in place of `makeScore`; screens hide what such songs don't have.

**Tech stack:** React, TypeScript, Vite, Vitest with Testing Library, Playwright, fflate, `DOMParser`.

**Spec:** `docs/superpowers/specs/2026-12-09-sheet-music-import-design.md`

## Global constraints

- All text goes in `src/i18n/en.json`, with the wording from Figma (B1, E8, E9, J4 and the Notice "No music found").
- Every change to a score goes through `src/core/score/edit.ts`. Nothing else edits notes.
- Never trust a file: refuse MusicXML over 20 MB, any `<!ENTITY`, more than 20,000 notes or 3,000 measures.
- `readDetails.ts` checks and copies `sheet`. `VERSION` in `practiceFile.ts` becomes 3, and version 2 files still open.
- Copies of recordings only when heard or exported. Rendered piano is a recording like any other.
- Tests beside each file; components get stories; `e2e` imports `test` from `e2e/test.ts`.
- Before committing: `npm run format`, `lint`, `typecheck`, `test`, `e2e`, checking exit codes.

## Review focus

1. A MusicXML file whose violin part has chords or two voices: only the top note of voice 1 on staff 1 is kept, and nothing overlaps (Task 1 test `keeps the top note of chords and the first voice`).
2. Triplets and other lengths that don't fall on a sixteenth: rounded, at least one sixteenth long, never overlapping (Task 1 test `rounds triplets without overlaps`).
3. A pickup measure: padded to a full measure, so bar numbers and beats line up (Task 1 test `pads a pickup measure`).
4. A file with only a piano part, or no notes: the violin comes from the first part, or the "No music found" error (Task 1 tests `uses the first part when no part is a violin`, `fails with no-music when there are no notes`).
5. A sheet-music song saved, closed and opened again from the library and from a `.counterpoint` file, with edits (Task 4 tests `keeps a sheet music song`, `opens version 2 files`).

---

### Task 1: Read MusicXML

**Files:**

- Create: `src/core/score/readMusicXml.ts`, `src/core/score/readMusicXml.test.ts`
- Create: `src/test/musicXml.ts` (small MusicXML strings for tests, built with a helper `musicXml({ parts })`)
- Modify: `src/core/engine/types.ts` (add `'no-music'` to `FailureReason`)

**Interfaces:**

- Produces: `readMusicXml(bytes: ArrayBuffer, fileName: string): SheetMusic`, throwing `EngineError('no-music')` when there is nothing to play and `EngineError('unreadable')` for anything else wrong.
- Produces: `interface SheetMusic { score: Score; piano: PlacedNote[]; title?: string }` and `interface PlacedNote { start: number; length: number; midi: number }` (sixteenths from the first bar line).
- Produces: `isSheetMusic(name: string): boolean` and `ACCEPTED_SHEET_MUSIC` (`.musicxml,.xml,.mxl` plus `application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml`).

- [ ] **Step 1: Write the failing tests** in `readMusicXml.test.ts`:
  - `reads the violin part of Ode to Joy`: the violin-and-piano fixture (copy of `homr-web/spike` answer, saved as `src/test/fixtures/ode-to-joy.musicxml`) gives 16 measures, `beatsPerBar` 4, `bpm` 96, `key.fifths` 2, 63 violin notes with the first `{ start: 0, length: 4, midi: 78 }`, and the dotted quarter in measure 4 as `{ start: 48, length: 6 }`.
  - `reads every piano note`: the same file gives 192 piano notes (3 per chord × 4 × 16) plus 32 bass notes.
  - `keeps the top note of chords and the first voice`
  - `rounds triplets without overlaps`: three eighth-note triplets in a beat become lengths `[1, 2, 1]` or similar, summing to 4, each ≥ 1.
  - `pads a pickup measure`: an `implicit="yes"` first measure of one beat puts its note at start 12 in 4/4.
  - `counts 6/8 as three quarter notes`: `beatsPerBar` 3 and bar length 12.
  - `keeps ties, fingering, dynamics and articulations`: `tied`, `finger`, `loudness`, `marks` (`staccato`, `accent`, `tenuto`, `hold` from fermata, `down-bow`, `up-bow`).
  - `keeps repeats, endings and the final bar line` in `signs`.
  - `uses the first part when no part is a violin`, and `finds the piano by name or by two staves`.
  - `opens compressed .mxl files` (zip with `META-INF/container.xml` pointing at the score).
  - `fails with no-music when there are no notes`.
  - `refuses entities, huge files and too many notes` (`unreadable`).

- [ ] **Step 2: Run them to see them fail:** `npx vitest run src/core/score/readMusicXml.test.ts` → fails, module missing.

- [ ] **Step 3: Implement `readMusicXml`.** Parse with `DOMParser` (`application/xml`; a `parsererror` element means `unreadable`). Walk each `part > measure`, keeping a cursor in divisions; `backup` and `forward` move it; `chord` notes share the previous start. Convert with `sixteenths = Math.round(divisions → 4 per quarter)`. The key's tonic is `(fifths * 7) mod 12` for major and that plus 9 for minor, with `scale` as in `score.ts`. Tempo comes from `sound[tempo]` or `metronome > per-minute`, 96 if missing. `measures` is the number of measures read. `title` is `work-title` or `movement-title`.

- [ ] **Step 4: Run the tests:** the same command → all pass.

- [ ] **Step 5: Commit** "Read MusicXML into a violin score and a piano part".

### Task 2: A piano sound

**Files:** Modify `src/core/audio/render.ts`, `src/core/audio/render.test.ts`

**Interfaces:**

- Produces: `renderPiano(notes: TimedNote[], duration: number, rate: number): Float32Array`

- [ ] **Step 1: Test** `renderPiano`: silence before the first note; sound within each note; it fades after the attack; never above 1 even with ten notes at once; length is `Math.ceil(duration * rate)`.
- [ ] **Step 2: Run** `npx vitest run src/core/audio/render.test.ts` → fails.
- [ ] **Step 3: Implement**: a few harmonics with an exponential decay and a 0.15-second release after the note ends, mixed and then scaled down only if the peak passes 0.9.
- [ ] **Step 4: Run** → passes. **Step 5: Commit** "Add a simple piano sound for backings from sheet music".

### Task 3: Sheet-music songs

**Files:**

- Modify: `src/core/project/types.ts` (`sheet?: Score`; `original?: Stereo`; `backing?: Stereo`)
- Create: `src/core/project/sheetSong.ts`, `src/core/project/sheetSong.test.ts`
- Modify: `src/test/projects.ts` (add `sheetProject({ piano }: { piano: boolean })`)

**Interfaces:**

- Consumes: `SheetMusic` (Task 1), `renderPiano` (Task 2).
- Produces: `sheetSong(music: SheetMusic, source: { title: string; fileName: string }): Project` and `evenGrid(score: Score): BeatGrid`.

- [ ] **Step 1: Tests:** `evenGrid` has `measures × beatsPerBar + 1` beats `60 / bpm` apart; `sheetSong` sets `sheet`, empty `melody`, no `original`, `duration` = last beat + 2 seconds, `backing` only when there are piano notes, and `settings.accompaniment` `'backing-metronome'` or `'metronome'`.
- [ ] **Step 2–4: Fail, implement, pass.** Piano notes are timed with `secondsAt(grid, position)` from `rhythm.ts`, rendered at `SAMPLE_RATE`, the same on both sides.
- [ ] **Step 5: Fix types** that relied on `original` and `backing` always being there (`npm run typecheck` lists them; Tasks 5 to 7 change the screens, so here only make the core compile, with `tracks` allowed to lack either). **Commit** "Make songs from sheet music".

### Task 4: Saving and opening

**Files:** Modify `src/core/project/readDetails.ts`, `practiceFile.ts`, `library.ts` and their tests.

**Interfaces:**

- Consumes: `Project.sheet` (Task 3).

- [ ] **Step 1: Tests:**
  - `readDetails`: `keeps a sheet music song` (a `sheetProject` round trip through JSON); refuses a `sheet` with notes past the last measure, overlapping notes, a bad key, `beatsPerBar` 0 or 17, more than 3,000 measures; refuses an empty `melody` without `sheet`.
  - `practiceFile`: a sheet song with and without a backing saves and opens; `opens version 2 files` (one written by the current code before this change, kept as `src/core/project/fixtures/version2.counterpoint`, made in Step 0 by running `savePracticeFile` on `testProject()` before changing anything); a version 4 file still says `newer-practice`.
  - `library`: saves and opens a song without `original`, and with neither recording, with `bytes` counting only what is there.
- [ ] **Step 2–4: Fail, implement, pass.** `readSheet` reuses `readNote`, `readPlace` and `readSigns`, with `length = measures × barLength`. Edits for sheet songs are checked against the sheet's length for every difficulty.
- [ ] **Step 5: Commit** "Save and open songs from sheet music".

### Task 5: Opening a MusicXML file

**Files:**

- Modify: `src/app/ProjectProvider.tsx` (+ its test), `src/core/project/projectStore.ts`, `src/core/project/sources.ts`
- Modify: `src/i18n/en.json` (`failure.no-music.title` "We couldn’t find any music", `failure.no-music.text` "No staves were found in this file. Try a sharper scan, or a PDF exported from a notation app.")

**Interfaces:**

- Consumes: `readMusicXml`, `isSheetMusic` (Task 1), `sheetSong` (Task 3).
- Produces: `OpenProject.tracks: { readonly original?: Stereo; readonly backing?: Stereo }` and `OpenProject.fromSheet: boolean`.

- [ ] **Step 1: Tests** in the provider's test: processing a `.musicxml` source opens review with no processing page and a score with the file's notes; changes and undo work; a file with no notes shows `failure.no-music` on the import page with "Choose another file".
- [ ] **Step 2–4: Fail, implement, pass.** In `process`, when `isSheetMusic(source.fileName)`: load, `readMusicXml`, `sheetSong`, `setProject`, go to review. `useWrittenProject` uses `project.sheet` when present instead of `makeScore`.
- [ ] **Step 5: Commit** "Open MusicXML files as songs".

### Task 6: The New song screen (B1)

**Files:** Modify `src/app/pages/import/ImportPage.tsx`, `components/upload/DropZone/*` (component, CSS, story, test), `src/core/audio/formats.ts`, `src/i18n/en.json`, `e2e/helpers.ts`

**Interfaces:**

- Consumes: `ACCEPTED_SHEET_MUSIC`, `isSheetMusic` (Task 1).
- Produces: `ACCEPTED_FILES` (audio and sheet music) in `formats.ts`; the file button is now named "Choose a file".

- [ ] **Step 1: Tests:** the drop zone takes `song.musicxml` and `song.mxl` and refuses `notes.txt`; the hint shows two lines, centred.
- [ ] **Step 2–4: Fail, implement, pass.** Texts, as in Figma B1: `import.eyebrow` "01 / Import", `import.title` "Make a violin score", `import.intro` "Start from a recording of a song, or from sheet music. Your music never leaves this device, so it stays private.", `import.source` "Your music", `import.formats` "Audio or sheet music", `import.next` "After import, review the violin part and backing track side by side.", `drop.title` "Drag and drop a song or sheet music", `drop.hint` "Recordings: MP3, WAV, M4A, AAC, FLAC or OGG.\nSheet music: MusicXML." (PDF, PNG and JPG come with homr-web), `drop.active` "Drop to add your music", `drop.wrongHint` "Choose a recording, or sheet music as MusicXML.", `drop.choose` "Choose a file", `drop.label` "Add a recording or sheet music", `workflow.import` "Import". The hint uses `white-space: pre-line`. Update `chooseFile` in `e2e/helpers.ts` to the new button name, and any end-to-end text that changed.
- [ ] **Step 5: Commit** "Take recordings or sheet music on the New song screen".

### Task 7: Review, practice and edit for sheet-music songs (E8, E9, J4)

**Files:** Modify `ScorePanel`, `ScoreHistory`, `ScoreExports`, `BackingPanel`, `AudioExports`, `SourceFile`, `ReviewPage`, `AccompanimentPanel`, `ScoreReader`, `EditorWorkspace`, their stories and tests; `src/i18n/en.json`.

**Interfaces:**

- Consumes: `OpenProject.fromSheet`, optional `tracks` (Task 5); `sheetProject` (Task 3).

- [ ] **Step 1: Tests**, each with `sheetProject({ piano: true })` and `({ piano: false })` beside the existing ones:
  - Review: no difficulty choice; intro "Check the violin part against the page, then practise or export it."; history "As read"; under the score "Violin part, as written"; backing panel with no "Original mix" choice and the hint "The piano part from the sheet music, played as a backing track."; the player titled "Piano backing"; source file "Source file · 0:42" stays.
  - No piano part: a "Metronome" panel saying "This sheet music has no piano part, so there is no backing track. Practise with the metronome instead.", with only "Metronome only" to export.
  - Practice: no difficulty badge; choices "No backing", "Cleaned backing", "Backing + metronome", "Metronome only", or only "No backing" and "Metronome only" without a piano part.
  - Edit: no difficulty choice.
- [ ] **Step 2–4: Fail, implement, pass.** New stories: `SheetMusic` and `NoPianoPart` where a panel changes.
- [ ] **Step 5: Commit** "Review, practise and edit songs from sheet music".

### Task 8: End to end, quality, and Figma check

**Files:** Create `e2e/sheetMusic.spec.ts`, `e2e/fixtures/ode-to-joy.musicxml`, `e2e/fixtures/violin-only.musicxml`, `e2e/fixtures/no-notes.musicxml`; modify `e2e/quality.spec.ts`, `e2e/helpers.ts`.

- [ ] **Step 1: Tests:**
  - `opens sheet music straight on review`: choose `ode-to-joy.musicxml`; heading "Ode to Joy" or the file name; "Ready to export"; no difficulty choice; "Piano backing".
  - `practises with the piano and metronome`: open practice, play, check the place moves and the choices.
  - `edits a song from sheet music`: change a note, undo.
  - `exports the backing and the violin part`: WAV and MusicXML downloads.
  - `has no backing without a piano part`: `violin-only.musicxml`, "Metronome" panel.
  - `says when a file has no music`: `no-notes.musicxml`, "We couldn’t find any music", then "Choose another file".
  - `keeps a song from sheet music`: reload, open from "Your songs", the score is there.
  - Add the E8, E9 and J4 screens to `quality.spec.ts`.
- [ ] **Step 2: Run** `npm run e2e` (outside the sandbox: it needs a local port) → all pass.
- [ ] **Step 3: Compare with Figma** B1, E8, E9 and J4 screenshots; list what differs (the PDF formats until homr-web).
- [ ] **Step 4: Run every check** (`format`, `lint`, `typecheck`, `test`, `e2e`) and check exit codes. **Commit** "Test starting a song from sheet music, end to end", then push to `main`.
