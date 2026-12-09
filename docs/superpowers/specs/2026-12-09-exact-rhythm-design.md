# Keeping sheet music exactly as written

## Why

A teacher's sheet music must reach the student as it was written. Today scores count in whole sixteenths and have one time signature, so music read from MusicXML loses triplets, notes shorter than a sixteenth and grace notes, and music in 3/8, 5/8, 7/8 or 9/8, or that changes time signature, is refused. The user asked for no rounding or dropping unless it cannot be avoided (9 December 2026).

## Goals, non-goals, anti-goals

- **Goals:** a MusicXML file opens with every tuplet, every note shorter than a sixteenth, every grace note and every time signature as written; the score is drawn, played, clicked, saved and exported that way; people can still move, repitch, delete and mark these notes.
- **Non-goals:** tools to create tuplets, grace notes, short notes or time changes in the editor (the user chose "keep and edit"; creating them is a later step). Songs from recordings keep being written in sixteenths.
- **Anti-goals:** any change to a song from a recording that a person would notice; old songs or files that stop opening; an editor change that breaks a tuplet into lengths that don't add up.

## Approaches

1. **Ticks, 960 to a quarter note (chosen 9 December 2026).** Whole numbers that hold triplets, quintuplets, sextuplets, 32nds, 64ths and grace-note timing. Tuplets are stored as groups, grace notes on the note they lead into, time signatures per bar. Old positions convert exactly (× 240).
2. **Fractions.** Exact for anything, but every sum and comparison in the editor, playback and file checks becomes fraction arithmetic, for no gain on real music.
3. **Sixteenths plus the original MusicXML.** Smallest change, but the two copies disagree after the first edit.

## Design

### The score (`src/core/score/types.ts`)

- Positions and lengths are **ticks**: `TICKS_PER_QUARTER = 960`, one sixteenth is 240. This applies to `WrittenNote`, `WrittenRest`, `spans`, history, edits and everything that measures time in a score.
- **Time signatures:** `meters: Meter[]`, each `{ measure: number; beats: number; beatType: 1 | 2 | 4 | 8 | 16 | 32 }`, sorted, the first at measure 0. A bar's length is `beats × 3840 / beatType` ticks. `beatsPerBar` goes; helpers give each bar's start and length.
- **Tuplets:** `tuplets?: Tuplet[]`, each `{ start; end; actual; normal }` in ticks, such as 3 in the time of 2. Notes and rests whose start falls inside belong to it. A tuplet never crosses a bar line.
- **Grace notes:** `WrittenNote.graces?: Grace[]`, each `{ midi; alter?; slash? }` (slash for an acciaccatura), in playing order.
- **Rests inside tuplets** are always listed, because the gaps there can't be worked out.
- `bpm` stays per quarter note.

### Reading (`readMusicXml.ts`)

- Durations become ticks: `round(duration × 960 / divisions)`. Every common division divides 960 exactly; others round to the nearest tick, which no one can hear or see.
- Keeps `<time-modification>` and `<tuplet>` as `tuplets`, `<grace>` notes as `graces` on the next note in the same voice, every `<time>` change as a `meter`, and the first key.
- Drops nothing it can keep. Remove `shortNotes` and the "Some notes were left out" note (E10 in Figma). Files saved with `shortNotes` still open; it's ignored.
- Still refused: meters whose beat type isn't 1, 2, 4, 8, 16 or 32, and tuplets that cross a bar line ("We can't use this time signature yet" for the first, `unreadable` for the second). Every other limit stays.

### Writing, drawing and playing

- **MusicXML export** writes `divisions` 960, `<time>` wherever the meter changes, `<time-modification>` and `<tuplet>` brackets, and `<grace/>` notes. OpenSheetMusicDisplay draws all of these.
- **Filling gaps** (`split` in `items.ts`) works in ticks and per bar; it writes lengths from the drawable values (whole to 64th, with dots), and never fills inside a tuplet.
- **Matching drawn notes to the score** (`useDrawnScore`) skips grace notes, so selecting and highlighting stay correct.
- **Playback:** a grace note sounds just before its note, taking a 32nd (or a third of the previous note, if shorter) from the note before; an acciaccatura half that.
- **Clicks:** one per beat of the bar's meter. Simple meters click on each beat (3/8 clicks three eighths); compound meters (6/8, 9/8, 12/8) click on each dotted quarter. The first click of a bar is strong.
- **Beat grid for songs from sheet music:** `evenGrid` gives a beat every quarter note at `bpm`, across all bars, however long each is; clicks come from the meters.

### Editing ("keep and edit")

- The toolbar's lengths and the keyboard's steps stay in sixteenths (240 ticks), so the editor looks and feels as today.
- A note or rest **inside a tuplet** can be repitched, deleted (it becomes a rest in the tuplet) and given symbols. Its length and place can't be changed: the length tools are disabled with the hint "This note is part of a triplet, so its length stays as written. If the triplet was read wrongly, remove it." (the tuplet's name: duplet, triplet, quintuplet, and so on, else "tuplet").
- A change elsewhere that would cut into a tuplet takes the whole tuplet's time, as if it were one note.
- **Remove triplet** (named after the tuplet: "Remove triplet", "Remove quintuplet"…), in the panel of a selected tuplet note, turns the tuplet back into plain notes, each at the length it is drawn with (three triplet eighths become three eighths). The rest of the bar makes room as when a note is lengthened, with the usual message about notes shortened or removed. This fixes tuplets that were read wrongly, which matters once PDFs and photos are read by homr (user, 9 December 2026).
- **Grace notes** move, repitch and delete with their note. Selecting a note shows its grace notes in the panel ("With 2 grace notes"); they can't be edited one by one.
- **Notes shorter than a sixteenth** outside tuplets behave as any other note. Changing their length uses the toolbar's lengths.
- Every rule lives in `edit.ts`, which still keeps every bar full.

### Old songs and files

- `VERSION` in `practiceFile.ts` becomes 4. Details gain `ticks: true`.
- `readDetails` converts anything without `ticks: true` (old files and songs already in the browser library): positions, lengths and span ends × 240, in the sheet and in every history version, and `beatsPerBar` becomes one meter. The library saves converted songs on their next change.
- Songs from recordings: `rhythm.ts` keeps writing sixteenths and multiplies by 240 at the end, so `makeScore` returns ticks. Nothing a person sees changes.
- `readDetails` checks the new fields: meters (sorted, first at 0, valid beat types, beats 1 to 32), tuplets (inside one bar, ratios 2 to 16, nothing overlapping), graces (at most 8 per note, midi 0 to 127), and every position against the real total length.

### Figma

- Remove E10 ("Short notes left out") on every device, and its arrow and note.
- Add, in group F (Edit: change notes), a screen per device: **F9 · Note in a triplet**, the editor with a triplet note selected, its lengths disabled with the hint, and a "Remove triplet" button. Add the hint's state to the length tools' component if it needs one.
- Show a triplet, a grace note and a time change in the E8 sheet-music review preview, so the drawing is designed.

## Testing

- Unit: reading each MusicXML feature (triplets, quintuplets, 32nds, 64ths, grace notes, acciaccaturas, time changes, 3/8, 6/8, 9/8, 5/8, key changes keep the first key); `split` per bar and around tuplets; every edit rule around tuplets and grace notes; playback timing of grace notes and clicks per meter; MusicXML export round trip (read → export → read gives the same score); conversion of version 2 and 3 files and of library songs; `readDetails` refusals for each new field.
- End to end: a fixture with triplets, a grace note and a change from 4/4 to 3/8 opens, draws (the tuplet bracket and grace note are on screen), plays, edits (repitch a triplet note, try to lengthen it, see the hint), saves and reopens; a song from a recording looks and plays as before; an old version 3 file opens.

## Left to the builder

Internal helper names; how `split` chooses between equal ways to fill a gap; the exact grace-note timing within the rule above; how the disabled length tools show their hint, following the existing editor patterns.
