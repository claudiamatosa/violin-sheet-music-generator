# Making scores without WebGPU

Date: 11 December 2026. Status: design, for approval.

## Why

Someone on NixOS, in Brave and in Firefox, sees "Scores can’t be made in this browser". Counterpoint asks the browser for the graphics card (WebGPU) before making a score, and stops when there is none. WebGPU is often missing or switched off on Linux, so these people can't make scores at all, although the audio models could run on the processor with WebAssembly, more slowly.

## Goals

- Without WebGPU, scores can still be made from recordings, on the processor.
- Before starting, the person is told that it will be slow, that turning on WebGPU makes it faster, and can go ahead or choose another file (the user, 11 December).
- "Scores can’t be made in this browser" stops telling people on a computer to use a computer, and appears only when a score really can't be made.

## Non-goals

- Instructions for turning on WebGPU in each browser and system.
- Measuring or estimating how long the slow way takes.
- Sheet music: MusicXML and PDFs don't use the audio models, so they get no warning.

## Anti-goals

- Warning people whose browser has WebGPU.
- Starting the slow way without asking.

## Approaches

The user chose **A**:

- **A. Ask when a recording is chosen (chosen).** After an audio file is dropped, if there is no WebGPU, a notice replaces the drop zone before anything starts. It asks at the moment it matters, only for recordings, and follows the sheet-music "Hard to read" notice and its "Read it anyway" button.
- B. A notice that stays on the import page whenever WebGPU is missing: no extra click, but shown to people who aren't making a score from a recording, and easy to skim past.
- C. A notice on the progress screen, with Stop: quickest to start, but it informs instead of asking.

## Design

### The notice (B group, every device)

Shown on the import page after an audio file is chosen, when the page gets no WebGPU adapter (`navigator.gpu?.requestAdapter()` gives nothing):

- Title: **Making the score here will be slow** (builder's call)
- Text, in the user's words: **Turning on WebGPU in the settings of your browser will make the creation of the score faster. If not, you can still proceed, but it will be considerably slower.**
- Buttons: **Make it anyway**, which starts the score on the processor, and **Choose another file**, which goes back to the drop zone (builder's call: the existing `import.another` text).

It uses the existing Notice component, with a new reason, `Reason=Slow browser`, designed in Figma first: a new state of the import screen on desktop, tablet and phone, with its arrow and prototype links.

### The slow way

- The worker gets `allowSlow: true` when the person chose "Make it anyway", and then doesn't stop without WebGPU.
- Separation (demucs-web) already falls back from WebGPU to WebAssembly by itself. Beat finding asks for `['webgpu', 'wasm']` instead of `['webgpu']`. The pitch model (Basic Pitch, TensorFlow.js) is made to fall back to its processor backend when it has no GPU.
- The progress screen is unchanged, except that "Usually takes a minute or two" becomes **This may take a long time** (builder's call) when the slow way is used.
- On a phone without WebGPU, the slow way may run out of memory. The existing "Something went wrong… may have run out of memory" message covers it.

### "Scores can’t be made in this browser"

Now shown only when neither WebGPU nor WebAssembly works, or workers are missing. New text (builder's call): **Update this browser, or try another one. You can still open a .counterpoint file here.**

## Tests

- Unit: the notice appears for audio without WebGPU, not with WebGPU, and not for MusicXML; "Make it anyway" starts the score with `allowSlow`; "Choose another file" goes back.
- End to end: a test with WebGPU hidden goes through the notice to a finished score with the test engine, and the screen joins `e2e/quality.spec.ts`.
- The worker: without WebGPU it stops with `unsupported` unless `allowSlow` is set.

## Left to the builder

- How the page asks for WebGPU (once, when an audio file is chosen) and how the answer reaches the worker.
- Whether TensorFlow.js picks its WebGL or processor backend without WebGPU, as long as it works without a GPU.
