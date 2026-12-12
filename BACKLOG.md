# Backlog

The remaining changes asked for on 12 December 2026, in a suggested order. Work on them one by one. Each has a GitHub issue: close it when the change is merged, then remove it from this list.

How to work is in `AGENTS.md`: Figma and the code change together, every change has unit and end to end tests, and the full checks run before every push. Ask before merging or pushing to `main`, as that deploys the app.

Those ticked are done on the `backlog` branch, which is not merged yet. The playback design is in `docs/superpowers/specs/2026-12-12-playback-design.md`.

## Small changes

These need no new design decisions, and touch the same few screens.

- [x] [#43](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/43) **Remove "After import, review the violin part and backing track side by side."** Text `import.next`, shown in `src/app/pages/import/ImportPage.tsx`.
- [x] [#41](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/41) **"Edit score" and "Practice score" become "Edit" and "Practice".** In `src/i18n/en.json`: `workflow.edit`, `workflow.practice`, `review.editScore`, `review.openScore`, `edit.eyebrow`, `practice.eyebrow`, and the mention in `overview.noteSheetText`. Many end to end tests find links by these names.
- [x] [#42](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/42) **No more "Back to review". A "New score" button on every screen.** `BackToReview` is used by the Edit and Practice pages, and `NewSongLink` by Review, where it says "New song" now. Both are the `headerAction` of `AppShell`.
- [x] [#38](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/38) **Undo and reset belong in Edit, not in Practice.** Edit already has both, so this only removes them: `ScoreHistory` is shown by `ScoreReader` in Practice, and also by `ScorePanel` in Review. Decided: Review loses undo only, and keeps reset. Redo has no use without undo, so it goes too, unless the user says otherwise.
- [x] [#44](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/44) **In Review, Edit gets a line of its own, before Practice.** The `practice-entry` block in `ScorePanel.tsx`.
- [x] [#45](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/45) **In Review, the PDF and MusicXML downloads get a visible section below the score**, at every screen size. `ScoreExports.tsx`.

## Layout

- [x] [#39](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/39) **"Your songs" shows more songs where there is room.** Otherwise the button to see all songs is at the bottom. `ImportPage.tsx` always shows two (`RECENT`), with the button in the heading.
- [x] [#40](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/40) **Larger text on wider screens.** Text sizes are tokens from Figma, so this starts there. Decided: from 1200 px wide, text is 2 px larger.

## Playback

These four share the same player, so design them together first (Figma and a short design), then build them one by one. The player is `src/core/audio/player.ts` with `usePlayback.ts`, used by `src/app/hooks/useScorePlayback.ts`. Edit and Practice both show `Transport`.

- [x] [#37](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/37) **Turn off the beat markers in Edit and Practice.** The moving band behind the beat, `BeatMarker`. In Practice, switching off "Follow notes" already hides it, but that also stops the score from following. Edit has no switch. Decided: it is this moving band, not the metronome clicks.
- [x] [#36](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/36) **Practice can start from a selected note.** `playFrom` in `useScorePlayback` already starts at a place in the score.
- [x] [#35](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/35) **Play on repeat: the whole piece, or a selected section.** In Edit and Practice.
- [x] [#34](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/34) **Change the playback speed, in Edit and Practice.** Presets with tempo names, such as Adagio and Andante, and fine adjustment. The hard part: the violin and the metronome are made by the app and can be made again at any speed, but slowing a recording also lowers the pitch unless it is stretched. Try a way to stretch it first, and listen to the result.

## Sound on the iPhone

- [ ] **No sound in Practice on the iPhone.** Reported on 12 December 2026. iPhones in silent mode mute sound made by a page, unless the page says that it plays music. Since the `backlog` branch it does (`playAsMusic` in `src/core/audio/player.ts`). Check on the phone, with silent mode on and off. If there is still no sound with silent mode off, the cause is another one.

## Last: the crash on Linux

- [ ] [#47](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/47) **Processing a recording crashes the browser on the NixOS machine when WebGPU is on.** The models run on the graphics card from `src/core/engine/worker.ts`, and `src/core/engine/hardware.ts` decides when.
  - The cause isn't known. Find out first, from that machine: the browser and version, the graphics card and driver (`chrome://gpu` in Brave, `about:support` in Firefox), the step it stops at, and whether the tab or the whole browser closes.
  - Since 12 December the import screen explains a tab that was closed while a score was being made. Check whether that shows there. A way out could be to offer the slow way after such a crash.

## Other open work

Not part of this list: the other [open issues](https://github.com/claudiamatosa/violin-sheet-music-generator/issues), smaller songs in Safari ([#29](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/29)), and the [homr-web issues](https://github.com/claudiamatosa/homr-web/issues), where publishing to npm waits for the npm account.
