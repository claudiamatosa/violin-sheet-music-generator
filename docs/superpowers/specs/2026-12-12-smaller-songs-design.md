# Smaller saved songs

Date: 12 December 2026. Status: approved by the user on 12 December. A choice of quality is a separate issue.

## Why

Three songs made from recordings take 268 MB in the browser. Each one keeps the original and the cleaned backing track as uncompressed WAV, about 21 MB a minute together. A `.counterpoint` file is as large, which makes it hard to send to anyone.

## Goals

- A saved song takes about a tenth of the space: about 10 MB instead of 88 MB for four minutes.
- Songs already in the browser shrink without anyone doing anything, and no song is ever at risk while that happens.
- `.counterpoint` files shrink too, and every older file still opens.
- The score, the clicks and the sound stay exactly in step.

## Non-goals

- Keeping the file that was imported. It stays where it was on the computer.
- A choice of quality, or a setting.

## Anti-goals

- Losing a recording because compressing it failed.
- Compressing the same sound twice, which would make it worse each time.
- Making anyone wait for compression.

## Approaches

The user chose **A** on 12 December:

- **A. Opus in the browser and in `.counterpoint` files (chosen).** Smallest everywhere. A WAV exported from a reopened song comes from the compressed sound.
- B. Opus only in the browser. Files keep the exact sound and stay large.
- FLAC in both: exact sound, but only about 45% smaller, and browsers can't make FLAC files.

## Measured

On a 4.1-minute song, in Chrome 158, Firefox 159 and the engine of Safari 27: all three make Opus, take 2.1 to 2.5 seconds for one recording, and open an Ogg Opus file in 0.8 to 1.4 seconds. The sound lines up with the original to the sample.

## Design

### Format

Ogg Opus, stereo, 160 kbit/s. The browser compresses with WebCodecs (`AudioEncoder`), and opens the result with `decodeAudioData`, as it does imported songs. A small module, `src/core/audio/opus.ts`, puts the compressed packets into an Ogg file and reads them back out. No new package.

### In the browser

1. A new song is saved at once as WAV, as today, so it is safe even if the tab is closed straight away.
2. Then, in the background, both recordings are compressed. The result is opened again and checked: the same length, and the same sound at several places.
3. Only if the check passes does the compressed version replace the WAV, in one step that either happens completely or not at all. If anything fails, the WAV stays.

Opening a song that still has WAV starts at step 2. That covers songs saved before this change, songs whose tab was closed too early, and songs made in a browser without `AudioEncoder` and later opened in an updated one.

The size on the songs page follows the version that is kept.

### `.counterpoint` files

- `VERSION` becomes 5. The recordings are `original.opus` and `backing.opus`, or `.wav` where a song has no compressed version.
- A song that is already compressed is copied into the file as it is, never compressed again. Opening a file keeps its recordings as they are, too.
- Versions 1 to 4 still open.

### Security

A file can come from anyone, and a small Opus file can unpack to hours of sound. Before anything is decoded, the length is added up from the packets themselves, not from what the file claims, and refused above the longest a song can be. The size limits for each part stay.

### When a browser can't play the sound

Safari before 18.4 can't open Ogg Opus. Opening such a file there shows the existing title, "We couldn't open that file", with a new text (builder's call): **The sound in this file can't be played in this browser. Update the browser, or try another one.** It needs a new Notice variant in Figma, `Reason=Sound not supported`. Nothing else changes on screen.

## Tests

- Unit: packets go into Ogg and come out unchanged; the length is counted from packets; a file that claims to be short but is long is refused; a failed or wrong result leaves the WAV; a compressed song is never compressed again; versions 1 to 4 open.
- End to end, in Chrome, Firefox and Safari: a song shrinks after it is made, opens again after a refresh, and goes through a `.counterpoint` file; an old WAV song shrinks when opened; the beat stays in step.
- `e2e/performance.spec.ts` still finds no copies of recordings left in memory.

## Left to the builder

- How the background work is stopped when the song is deleted or another is opened.
- How close the sound must be to pass the check.
