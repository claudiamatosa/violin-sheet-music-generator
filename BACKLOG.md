# Backlog

The remaining changes asked for on 12 December 2026, in a suggested order. Work on them one by one. Each has a GitHub issue: close it when the change is merged, then remove it from this list.

How to work is in `AGENTS.md`: Figma and the code change together, every change has unit and end to end tests, and the full checks run before every push. Ask before merging or pushing to `main`, as that deploys the app.

## First: check on the iPhone

- [ ] [#33](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/33) **Reading a PDF crashes or reloads the page.** The fix is merged but not tried on a phone. Reading two pages peaked at 4.7 GB in WebKit on a Mac, and now at 1.4 GB. If a phone still closes the page, the import screen now explains it.
  - A 4-page PDF still failed on 12 December at about 15:00, but the fix was not live yet, so that was the old version.
  - Once the fix is live, read a one-page PDF and the same 4-page one on the iPhone, in Chrome and in DuckDuckGo. If it works, close the issue.
  - If it still crashes, the next step is to release each model when its step ends, or run each step in a worker of its own. About 830 MB was in real use while reading, about 480 MB of it for the models and OpenCV. The work is in the homr-web repository.
  - Related: [#22](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/22), the same question for recordings.

## Small changes

These need no new design decisions, and touch the same few screens.

- [ ] [#43](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/43) **Remove "After import, review the violin part and backing track side by side."** Text `import.next`, shown in `src/app/pages/import/ImportPage.tsx`.
- [ ] [#41](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/41) **"Edit score" and "Practice score" become "Edit" and "Practice".** In `src/i18n/en.json`: `workflow.edit`, `workflow.practice`, `review.editScore`, `review.openScore`, `edit.eyebrow`, `practice.eyebrow`, and the mention in `overview.noteSheetText`. Many end to end tests find links by these names.
- [ ] [#42](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/42) **No more "Back to review". A "New score" button on every screen.** `BackToReview` is used by the Edit and Practice pages, and `NewSongLink` by Review, where it says "New song" now. Both are the `headerAction` of `AppShell`.
- [ ] [#38](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/38) **Undo and reset belong in Edit, not in Practice.** Edit already has both, so this only removes them: `ScoreHistory` is shown by `ScoreReader` in Practice, and also by `ScorePanel` in Review. Decided: Review loses undo only, and keeps reset. Redo has no use without undo, so it goes too, unless the user says otherwise.
- [ ] [#44](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/44) **In Review, Edit gets a line of its own, before Practice.** The `practice-entry` block in `ScorePanel.tsx`.
- [ ] [#45](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/45) **In Review, the PDF and MusicXML downloads get a visible section below the score**, at every screen size. `ScoreExports.tsx`.

## Layout

- [ ] [#39](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/39) **"Your songs" shows more songs where there is room.** Otherwise the button to see all songs is at the bottom. `ImportPage.tsx` always shows two (`RECENT`), with the button in the heading.
- [ ] [#40](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/40) **Larger text on wider screens.** Text sizes are tokens from Figma, so this starts there. Decided: from 1200 px. The user said "by 2em", which as CSS means twice the size: confirm whether that or 2 px larger is meant before building.

## Playback

These four share the same player, so design them together first (Figma and a short design), then build them one by one. The player is `src/core/audio/player.ts` with `usePlayback.ts`, used by `src/app/hooks/useScorePlayback.ts`. Edit and Practice both show `Transport`.

- [ ] [#37](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/37) **Turn off the beat markers in Edit and Practice.** The moving band behind the beat, `BeatMarker`. In Practice, switching off "Follow notes" already hides it, but that also stops the score from following. Edit has no switch. Decided: it is this moving band, not the metronome clicks.
- [ ] [#36](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/36) **Practice can start from a selected note.** `playFrom` in `useScorePlayback` already starts at a place in the score.
- [ ] [#35](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/35) **Play on repeat: the whole piece, or a selected section.** In Edit and Practice.
- [ ] [#34](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/34) **Change the playback speed, in Edit and Practice.** Presets with tempo names, such as Adagio and Andante, and fine adjustment. The hard part: the violin and the metronome are made by the app and can be made again at any speed, but slowing a recording also lowers the pitch unless it is stretched. Try a way to stretch it first, and listen to the result.

## Other open work

Not part of this list: the other [open issues](https://github.com/claudiamatosa/violin-sheet-music-generator/issues), smaller songs in Safari ([#29](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/29)), and the [homr-web issues](https://github.com/claudiamatosa/homr-web/issues), where publishing to npm waits for the npm account.
