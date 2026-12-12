# Smaller saved songs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep recordings as Opus in the browser and in `.counterpoint` files, about a tenth of the size, without ever risking a song.

**Architecture:** `src/core/audio/ogg.ts` puts Opus packets into an Ogg file and measures one from its packets. `src/core/audio/opus.ts` compresses with `AudioEncoder`, checks the result against the original, and decodes. The library still saves WAV first; a background step, `useShrinking`, then swaps in the compressed version in one transaction. `.counterpoint` files (version 5) copy the compressed recordings as they are.

**Tech Stack:** TypeScript, WebCodecs, Web Audio, IndexedDB, fflate, Vitest with fake-indexeddb, Playwright in Chrome, Firefox and WebKit. No new package.

**Spec:** `docs/superpowers/specs/2026-12-12-smaller-songs-design.md` (approved 12 December 2026)

## Global Constraints

- Ogg Opus, 2 channels, 48 kHz, 160 000 bit/s.
- A WAV is replaced only after its compressed version has been opened and checked. Any failure leaves the WAV.
- Sound that is already compressed is copied, never compressed again.
- `VERSION` becomes 5. Versions 1 to 4 still open.
- Nothing is decoded before its length, counted from its packets, is known to be at most `LONGEST_SAVED` seconds.
- New text, in Figma first (`Notice`, `Reason=Sound not supported`): title "We couldn’t open that file", text "The sound in this file can’t be played in this browser. Update the browser, or try another one."
- Full checks before every push (`AGENTS.md`).

## Decisions this plan makes

- Compressed recordings are kept in a new field, `opus`, beside the old `original` and `backing`. A tab still running the previous version then finds a song without recordings, instead of playing compressed bytes as loud noise.
- The check passes when the lengths differ by at most one sample in 48 000 and the sound of the whole recording matches the original with a correlation of at least 0.9 with no shift. A silent recording must stay silent.
- One recording is compressed at a time, one song at a time, and stops when the song is deleted or another one is opened.

## Review Focus

1. The tab is closed, or the song deleted, halfway through compressing: the song opens with all its sound next time, and a deleted song does not come back.
2. The browser is full while the compressed version is written: the WAV stays and no warning appears, since nothing is lost.
3. A small `.counterpoint` file whose Opus unpacks to hours, or whose claimed length is wrong: refused before decoding.
4. Two tabs open on the same song: both keep working, and the recordings are there afterwards.
5. A very quiet or silent backing track: compressed or kept, but never lost or replaced by noise.

Each has its test in Task 2, 3 or 4.

---

### Task 1: The message in Figma

- [ ] Add `Reason=Sound not supported` to `Notice`, with the text above and "Choose another file". Screenshot it.
- [ ] Add the reason `sound` to `FailureReason`, with its two texts in `en.json`.

### Task 2: Ogg and Opus

**Files:** `src/core/audio/ogg.ts`, `ogg.test.ts`, `src/core/audio/opus.ts`, `opus.test.ts`.

**Interfaces:**

- `writeOgg(packets: Uint8Array[], header: Uint8Array, frames: number): ArrayBuffer`: `header` is the OpusHead from the encoder, `frames` the length at 48 kHz.
- `readOgg(bytes: Uint8Array): { packets: Uint8Array[]; seconds: number }`: checks each page's checksum; `seconds` is added up from the packets; throws on anything malformed.
- `canCompress(): Promise<boolean>`
- `compress(recording: Stereo, signal: AbortSignal): Promise<ArrayBuffer | undefined>`: `undefined` when the result fails the check.
- `matches(a: Stereo, b: Stereo): boolean`
- `decodeSound(bytes: Uint8Array): Promise<Stereo>`: WAV by `decodeOwnWav`, Ogg after the length check. Throws `EngineError('sound')` when the browser can't decode it.

- [ ] Failing unit tests: `puts packets in and takes the same ones out`; `counts the length from the packets, not the claimed one`; `refuses broken checksums and cut-off files`; `refuses sound longer than a song before decoding it`; `matches the same sound, not a shifted, shorter, louder-noise or silent one`; `a silent recording matches only silence`.
- [ ] Implement, then run `compress` in all three browsers through the end-to-end build (Task 5 keeps that test).
- [ ] Commit "Compress recordings as Opus".

### Task 3: The library shrinks songs

**Files:** `src/core/project/library.ts`, `src/core/project/useShrinking.ts`, their tests, `src/app/ProjectProvider.tsx`.

**Interfaces:**

- `Library.sounds(id): Promise<{ original?: ArrayBuffer; backing?: ArrayBuffer; compressed: boolean } | undefined>`
- `Library.shrink(id, sounds: { original?: ArrayBuffer; backing?: ArrayBuffer }): Promise<void>`: one transaction; does nothing when the song is gone or already compressed; updates `bytes`.
- `Project.compressed?: { original?: ArrayBuffer; backing?: ArrayBuffer }`, set only by opening a `.counterpoint` file, so `save` keeps those bytes as they are.
- `useShrinking(library, songId, isSaved)`

- [ ] Failing tests: `keeps a new song as WAV, then swaps in the compressed version`; `opens a compressed song with its sound`; `leaves the WAV when compressing fails, does not match, or finds no room`; `does not bring back a song deleted meanwhile`; `stops when another song is opened`; `two tabs can shrink the same song`; `shrinks a song kept before this change when it is opened`; `never compresses twice`.
- [ ] Implement; the songs page shows the new size. Commit "Keep recordings compressed in the browser".

### Task 4: Smaller `.counterpoint` files

**Files:** `src/core/project/practiceFile.ts` and its test, `src/app/ProjectProvider.tsx`.

**Interfaces:** `savePracticeFile(project, sounds?): Blob` uses `sounds` from `Library.sounds` when they are compressed, else WAV from the project.

- [ ] Failing tests: `copies compressed recordings unchanged into a file, and back`; `opens versions 1 to 4`; `refuses Opus that lasts longer than a song`; `refuses a file with a recording in both formats`; `says when this browser cannot play the sound`; `an older app is told the file is newer`.
- [ ] Implement with `VERSION = 5`. Commit "Save smaller .counterpoint files".

### Task 5: In real browsers

**Files:** `e2e/songs.spec.ts`, `e2e/performance.spec.ts`, `README.md`.

- [ ] Tests in Chrome, Firefox and WebKit: a song made in the app shrinks, opens with sound after a refresh, and goes through a `.counterpoint` file; a WAV song from version 4 shrinks when opened; the same beep is heard at the same time before and after. `performance.spec.ts` finds no copies left after shrinking.
- [ ] Measure the three songs in `.tmp/songs-for-testing` locally and note the sizes. They are never uploaded or committed.
- [ ] Full checks, then the final review. Commit "Test smaller songs in every browser".
