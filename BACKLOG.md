# Backlog

The remaining changes asked for on 12 December 2026, in a suggested order. Work on them one by one. Each has a GitHub issue: close it when the change is merged, then remove it from this list.

How to work is in `AGENTS.md`: Figma and the code change together, every change has unit and end to end tests, and the full checks run before every push. Ask before merging or pushing to `main`, as that deploys the app.

## Sound on the iPhone

- [ ] **No sound in Practice on the iPhone.** Reported on 12 December 2026. iPhones in silent mode mute sound made by a page, unless the page says that it plays music. It does now (`playAsMusic` in `src/core/audio/player.ts`). Check on the phone, with silent mode on and off. If there is still no sound with silent mode off, the cause is another one.

## Last: the crash on Linux

- [ ] [#47](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/47) **Processing a recording crashes the browser on the NixOS machine when WebGPU is on.** The models run on the graphics card from `src/core/engine/worker.ts`, and `src/core/engine/hardware.ts` decides when.
  - The cause isn't known. Find out first, from that machine: the browser and version, the graphics card and driver (`chrome://gpu` in Brave, `about:support` in Firefox), the step it stops at, and whether the tab or the whole browser closes.
  - Since 12 December the import screen explains a tab that was closed while a score was being made. Check whether that shows there. A way out could be to offer the slow way after such a crash.

## Other open work

Not part of this list: the other [open issues](https://github.com/claudiamatosa/violin-sheet-music-generator/issues), smaller songs in Safari ([#29](https://github.com/claudiamatosa/violin-sheet-music-generator/issues/29)), and the [homr-web issues](https://github.com/claudiamatosa/homr-web/issues), where publishing to npm waits for the npm account.
