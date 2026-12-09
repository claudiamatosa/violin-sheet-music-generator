# Keeping sheet music exactly as written: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** scores count in ticks (960 to a quarter note), with a time signature per bar, tuplets and grace notes, so sheet music opens, plays, edits, saves and exports exactly as written.

**Architecture:** one unit change (sixteenths × 240) through every module, behind small helpers for bars (`bars.ts`). New score fields: `meters`, `tuplets`, `WrittenNote.graces`. Songs from recordings keep their rhythm code and are multiplied at the end. Old songs convert when read.

**Tech stack:** TypeScript, React, Vitest, Playwright, OpenSheetMusicDisplay.

**Spec:** `docs/superpowers/specs/2026-12-09-exact-rhythm-design.md`

## Global constraints

- `TICKS_PER_QUARTER = 960`; a sixteenth is 240 ticks; a whole note is 3840.
- Meters: `beatType` ∈ {1, 2, 4, 8, 16, 32}, `beats` 1–32, first meter at measure 0.
- Compound meters (beats 6, 9 or 12 over 8) click on dotted quarters; other meters click on each beat.
- Grace notes sound just before their note, taking a 32nd (480 ticks' time) or a third of the previous note if shorter; an acciaccatura (`slash`) takes half that.
- A change that cuts into a tuplet takes the whole tuplet. Notes in a tuplet keep their place and length.
- Hint text: "This note is part of a {name}, so its length stays as written. If the {name} was read wrongly, remove it." with names duplet, triplet, quadruplet, quintuplet, sextuplet, septuplet, else tuplet. All text in `en.json`; Figma has the triplet case (F9).
- `VERSION` 4, details carry `ticks: true`; anything without it converts (× 240).
- Songs from recordings must look and play exactly as before.
- Every change to a score goes through `edit.ts`. `readDetails.ts` checks every new field.

## Review focus

1. A song from a recording: its score, playback and exports are the old ones × 240 (Task 1 golden test `recording songs keep their score`, Task 3 `performance of a recording song is unchanged`).
2. A file saved before this change, and a song already in the browser, opens with its edits (Task 6 `converts version 3 files with edits`, `converts library songs`).
3. Editing next to a tuplet never leaves a broken tuplet (Task 2 `a change that cuts into a tuplet takes all of it`).
4. A bar of 3/8 after 4/4: bar lines, clicks, the place shown in practice and the editor's "Measure · Beat" are right (Tasks 1, 3, 7 tests with `mixedMeters()`).
5. Read → export → read gives the same score (Task 4 `round trip keeps tuplets, graces and meters`).

---

### Task 1: Ticks, meters and bars

**Files:** create `src/core/score/ticks.ts`, `src/core/score/bars.ts` (+ tests); modify `types.ts`, `items.ts`, `score.ts`, `rhythm.ts`, `edit.ts` (unit only), `history.ts` (none), and every caller of `barLengthOf` and of sixteenth arithmetic (listed by `grep -rn "barLengthOf\|sixteenth\|/ 4\|\* 4\|% 4\|\* 16" src`); `src/test/projects.ts` (`mixedMeters()` helper: two bars of 4/4 then two of 3/8).

**Interfaces (produced):**

- `ticks.ts`: `TICKS_PER_QUARTER = 960`, `SIXTEENTH = 240`, `WHOLE = 3840`.
- `types.ts`: `interface Meter { measure: number; beats: number; beatType: 1 | 2 | 4 | 8 | 16 | 32 }`; `interface Tuplet { start: number; end: number; actual: number; normal: number }`; `interface Grace { midi: number; alter?: Alter; slash?: boolean }`; `Score` loses `beatsPerBar`, gains `meters: Meter[]` and `tuplets?: Tuplet[]`; `WrittenNote.graces?: Grace[]`. `BeatGrid` keeps `beatsPerBar` (for recordings).
- `bars.ts`: `meterAt(score, measure): Meter`; `barLength(meter): number`; `barStart(score, measure): number`; `measureAt(score, position): number`; `totalLength(score): number`; `clickLength(meter): number` (dotted quarter for compound, else one beat); `firstBeatsPerBar(score): number` (for places that still show one number).
- `items.ts`: `VALUES` in ticks from whole (3840) to 64th (60) with dots; `split(start, end, score)` splits at each bar line and beat, never inside a tuplet.
- `score.ts`: `makeScore` returns ticks and `meters: [{ measure: 0, beats: grid.beatsPerBar, beatType: 4 }]`.
- `rhythm.ts`: `secondsAt(grid, tick)` and `tickAt(grid, seconds)` (renamed from `sixteenthAt`), grid beats still one per quarter note.

- [ ] **Step 0:** before changing anything, save `src/core/score/fixtures/recordingScores.json`: `makeScore` for `sampleProject()` and the e2e engine's melody at each difficulty, in sixteenths.
- [ ] **Step 1: Tests:** `bars.test.ts` (`mixedMeters()`: bar lengths 3840, 3840, 1440, 1440; `barStart` 0, 3840, 7680, 9120; `measureAt(score, 9000)` = 2; `clickLength` of 6/8 = 1440, of 3/8 = 480, of 4/4 = 960); `items.test.ts` (`split` across a 4/4 → 3/8 bar line; gaps filled from `VALUES` in ticks; nothing written inside a tuplet); `score.test.ts` `recording songs keep their score` (each fixture score × 240 equals the new `makeScore`).
- [ ] **Step 2–4:** fail, implement, pass. Change every caller to the helpers until `npm run typecheck` passes.
- [ ] **Step 5:** run `npm test`; commit "Count scores in ticks, with a time signature per bar".

### Task 2: Editing around tuplets and grace notes (`edit.ts`)

**Interfaces:** `tupletAt(score, position): Tuplet | undefined`; `removeTuplet(score, tuplet): Edit` (each note and rest becomes its drawn length, `length × actual / normal`, placed one after another from the tuplet's start through `place`, so the bar makes room); `isFixed(score, item): boolean` (inside a tuplet); `place` treats a tuplet as one item when cut into; `setLength` and `moveTo` return the score unchanged for fixed items; `remove` inside a tuplet leaves a listed rest of the same length; graces travel with `moveTo` and `setPitch` keeps them; `nextLength`/`dotted` in ticks.

- [ ] **Step 1: Tests:** `a change that cuts into a tuplet takes all of it` (a quarter placed over the second note of a triplet removes all three and their tuplet); `notes in a tuplet keep their place and length`; `deleting a note in a tuplet leaves a rest in it`; `repitching keeps grace notes`; `moving a note brings its grace notes`; `removing a triplet makes plain notes at their drawn lengths` (three triplet eighths of 320 become three of 480, the next note shortened by 480, `shortened` 1); every existing edit test still passes in ticks.
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit "Keep tuplets and grace notes whole when editing".

### Task 3: Playing, clicking and following (`performance.ts`, `playOrder.ts`)

**Interfaces:** `perform(score, grid, duration, followScore)` unchanged signature; positions in ticks; clicks from each bar's meter via `clickLength`, the first of each bar strong; grace notes become `TimedNote`s before their note per the global constraint; `arrange` uses `barStart`/`barLength` per measure.

- [ ] **Step 1: Tests:** `performance of a recording song is unchanged` (notes and clicks equal the old ones for the fixture songs); `clicks follow each bar's meter` (`mixedMeters()`: 4 + 4 + 3 + 3 clicks, strong at each bar start; 6/8 gives 2 per bar); `grace notes sound just before their note` (timing per the constraint; acciaccatura half); `repeats work across bars of different lengths`.
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit "Play and click scores with tuplets, grace notes and changing meters".

### Task 4: Writing MusicXML (`musicxml.ts`)

**Interfaces:** `toMusicXml(score, title, part)` unchanged; `divisions` 960; `<time>` at each meter change; `<time-modification>` and `<tuplet type="start|stop">` for tuplets; `<grace/>` (with `slash="yes"`) before their note.

- [ ] **Step 1: Tests:** `writes a time signature where the meter changes`; `writes tuplets with brackets`; `writes grace notes before their note`; `round trip keeps tuplets, graces and meters` (needs Task 5: mark it `.todo` until Task 5, then enable).
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit "Write tuplets, grace notes and changing meters to MusicXML".

### Task 5: Reading MusicXML (`readMusicXml.ts`)

**Interfaces:** `SheetMusic` loses `shortNotes`; reader keeps `tuplets` (from `time-modification` and `tuplet` brackets), `graces` (attached to the next note of the same voice), `meters` (every `<time>`), the first key; refuses beat types outside the set with `time-signature`, tuplets crossing a bar line with `unreadable`.

- [ ] **Step 1: Tests:** reading triplets, quintuplets, 32nds and 64ths exactly; grace notes and acciaccaturas; 4/4 → 3/8 → 4/4; 6/8, 9/8, 5/8, 7/8; a key change keeps the first key; enable the round-trip test from Task 4. Replace the tests that expected rounding, `shortNotes` or `time-signature` refusals for valid meters.
- [ ] **Step 2–4:** fail, implement, pass. Remove `shortNotes` from `sheetSong`, `Project` and `ScorePanel` (E10), and their texts. **Step 5:** commit "Read sheet music exactly as written".

### Task 6: Saving and converting (`readDetails.ts`, `practiceFile.ts`, `library.ts`, `sheetSong.ts`)

**Interfaces:** details carry `ticks: true`; `readDetails` converts details without it (× 240 for positions, lengths and span ends in `sheet` and every history version; `beatsPerBar` of an old sheet → one meter); checks meters, tuplets and graces per the spec; ignores `shortNotes`; `VERSION = 4`; `evenGrid(score)` gives a beat every quarter note across all bars.

- [ ] **Step 1: Tests:** `converts version 2 files` (existing fixture) and `converts version 3 files with edits` (new fixture made in Step 0 from the current code); `converts library songs` (a saved song without `ticks`); refusals for each new field; `evenGrid` over mixed meters.
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit "Save scores in ticks, and convert older songs".

### Task 7: Drawing and the editor

**Files:** `useDrawnScore.ts` (× 3840 instead of × 16; skip grace notes), `expectedHeight.ts`, `BeatMarker`, `DraftNote`, `useItemText.ts`, `useScoreEditor.ts` (steps of 240; fixed items), `EditorToolbar` (lengths in ticks; `Selection` "tuplet note" disables lengths), `NotePanel` (tuplet hint, disabled place and length steppers, a "Remove {name}" button calling `removeTuplet`; "With {count} grace notes"), `ScoreReader`, `useScorePlayback.ts` (beat text per bar), `en.json`, stories for the tuplet-note state.

- [ ] **Step 1: Tests:** "Remove triplet" turns the triplet into plain notes and shows the usual message; selecting a triplet note shows "Measure 2 · Beat 3 · In a triplet", the hint, and disabled length tools and place arrows; grace note count shown; highlighting and selection still match notes when a grace note is drawn; practice place text over `mixedMeters()`.
- [ ] **Step 2–4:** fail, implement, pass. Compare F9 and E8 in Figma. **Step 5:** commit "Edit and show tuplets, grace notes and changing meters".

### Task 8: End to end

**Files:** `e2e/fixtures/exact-rhythm.musicxml` (triplets, a grace note, 4/4 → 3/8), `e2e/exactRhythm.spec.ts`, `e2e/quality.spec.ts` (tuplet note screen).

- [ ] **Step 1: Tests:** opens and draws the tuplet bracket and grace note; plays with clicks; selecting a triplet note shows the hint and the length tools are disabled; repitching works; "Remove triplet" makes it plain notes; saves and reopens; a version 3 `.counterpoint` file opens; a recording song looks as before (existing tests).
- [ ] **Step 2:** run all checks (`format`, `lint`, `typecheck`, `test`, `e2e`), check exit codes; commit "Test exact rhythms end to end"; merge and push.
