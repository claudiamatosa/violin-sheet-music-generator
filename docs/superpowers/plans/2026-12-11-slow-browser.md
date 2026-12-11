# Making scores without WebGPU Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let people whose browser has no WebGPU make scores from recordings on the processor, after a notice that says it will be slow and that turning on WebGPU makes it faster.

**Architecture:** The engine gains `canRunFast()`, asked on the page when an audio file is chosen. Without WebGPU, the import page shows a notice instead of starting; "Make it anyway" calls `process` with a source marked `allowSlow`, which the worker reads to run the beat model on WebAssembly as well as WebGPU instead of stopping. Separation already falls back by itself.

**Tech Stack:** React 19, TypeScript, onnxruntime-web 1.31.1 (`onnxruntime-web/webgpu`), demucs-web 1.0.2, Basic Pitch on TensorFlow.js 3, Vitest, Playwright, Figma through the Figma MCP server.

**Spec:** `docs/superpowers/specs/2026-12-11-slow-browser-design.md`

## Global Constraints

- Figma first: the notice, its variant and the screens are designed in the Counterpoint Figma file before the code, and both match at the end (`AGENTS.md`).
- Exact text, in `src/i18n/en.json` and Figma:
  - `import.slow.title`: "Making the score here will be slow"
  - `import.slow.text`: "Turning on WebGPU in the settings of your browser will make the creation of the score faster. If not, you can still proceed, but it will be considerably slower."
  - `import.slow.proceed`: "Make it anyway"
  - the second button reuses `import.another`: "Choose another file"
  - `processing.slow`: "This may take a long time"
  - `failure.unsupported.text`: "Update this browser, or try another one. You can still open a .counterpoint file here."
- Sheet music (MusicXML) and `.counterpoint` files never show the notice.
- Nothing starts the slow way without "Make it anyway".
- The page may only contact itself; no new requests.
- Every component has a story; new screens join `e2e/quality.spec.ts`; targets 44 px with `pointer: coarse`.
- Before each push (and before committing a very large change): `npm run format`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run e2e`, all exit 0 (AGENTS.md, changed 11 December).

## Review Focus

1. A browser where `navigator.gpu` exists but `requestAdapter()` rejects or returns `null` (Brave on Linux): treated as no WebGPU, the notice shows, nothing throws.
2. A failure in the slow way, then "Try again": the retry stays slow and doesn't ask again.
3. A MusicXML or `.counterpoint` file dropped in a browser without WebGPU: opens as today, no notice.
4. "Choose another file" from the notice with another recording: the notice shows again for the new file, nothing starts.
5. The worker asked to run fast but finding no WebGPU (the adapter lost between the page's check and the worker's): it still stops with `unsupported`, as today.

Each has its test in Task 2 or Task 3.

---

### Task 1: Figma

**Files:** the Counterpoint Figma file (`mEZY3Lw81M4LoEaHYtHRYm`), no code.

- [ ] **Step 1:** Load the `figma:figma-use` and `figma:figma-generate-design` skills, and read the file's "Start here" page. Find the `Notice` component and the import screens (group B) on desktop, tablet and phone.
- [ ] **Step 2:** Add `Reason=Slow browser` to `Notice` on its Components page: the title and text above, actions "Make it anyway" (primary) and "Choose another file" (secondary), the same icon and layout as the other reasons, colours and spacing bound to variables.
- [ ] **Step 3:** Add the import screen in that state to group B on every device, using the new variant, with a labelled arrow from the import screen ("No WebGPU") and on to processing ("Make it anyway"), prototype links, and the overview map updated.
- [ ] **Step 4:** Add `Speed=Slow` to the processing panel component, showing "This may take a long time" where "Usually takes a minute or two" is. Change the `failure.unsupported` text everywhere it appears in Figma (C3 and the matching Notice variant) to the new text.
- [ ] **Step 5:** Screenshot each changed screen and check it, then note in the summary what changed.

### Task 2: The engine runs without WebGPU when allowed

**Files:**

- Create: `src/core/engine/hardware.ts`, `src/core/engine/hardware.test.ts`
- Modify: `src/core/engine/types.ts` (`Engine`), `src/core/engine/worker.ts`, `src/core/engine/browserEngine.ts`, `src/core/engine/browserEngine.test.ts`, `src/core/engine/e2eEngine.ts`, `src/core/engine/e2eEngine.test.ts`

**Interfaces:**

- Produces:
  - `hasWebGpu(gpu?: { requestAdapter(): Promise<unknown> }): Promise<boolean>` in `hardware.ts`: true only for an adapter; `undefined`, `null` and a rejection give false.
  - `beatProviders(fast: boolean, allowSlow: boolean): ('webgpu' | 'wasm')[]` in `hardware.ts`: `['webgpu']` when fast, `['webgpu', 'wasm']` when only allowed slow; throws `new EngineError('unsupported')` when neither.
  - `Engine.canRunFast(): Promise<boolean>`; `Engine.analyse(audio, onUpdate, signal, options?: { allowSlow?: boolean })`.
  - Worker `Request` gains `allowSlow: boolean`.
  - `e2eEngine`: `?gpu=none` makes `canRunFast()` false, and `analyse` without `allowSlow` throws `unsupported`.
- The worker replaces its own check with `beatProviders(await hasWebGpu(navigator.gpu), allowSlow)` and uses the result for the beat session. TensorFlow.js must work without a GPU: if Basic Pitch fails without WebGL, set its backend to `cpu` when `allowSlow` and there is no WebGPU.

- [ ] **Step 1: Failing tests.** `hardware.test.ts`: `has WebGPU only with an adapter` (adapter object gives true; no `gpu`, `null` adapter and a rejecting `requestAdapter` give false); `runs the beats on WebGPU when it can` (`beatProviders(true, false)` is `['webgpu']`); `falls back to WebAssembly only when allowed` (`beatProviders(false, true)` is `['webgpu', 'wasm']`; `beatProviders(false, false)` throws an `EngineError` with reason `unsupported`). `browserEngine.test.ts`: `sends allowSlow to the worker` (the posted request has `allowSlow: true` when given, `false` by default). `e2eEngine.test.ts`: `can pretend there is no WebGPU` (with `?gpu=none`, `canRunFast()` is false, and `analyse` without `allowSlow` rejects with `unsupported`, with it resolves).
- [ ] **Step 2:** `npx vitest run src/core/engine` fails.
- [ ] **Step 3:** Implement as in Interfaces.
- [ ] **Step 4:** Tests pass.
- [ ] **Step 5:** Commit "Run the audio models without WebGPU when allowed".

### Task 3: The notice, and the slow way through the app

**Files:**

- Modify: `src/core/project/sources.ts` (`Source.allowSlow?: boolean`), `src/core/project/projectStore.ts` (`ProjectStore.canRunFast`), `src/app/ProjectProvider.tsx`, `src/app/pages/import/ImportPage.tsx`, `src/app/pages/import/ImportPage.test.tsx`, `src/app/pages/processing/components/progress/ProcessingPanel/ProcessingPanel.tsx` (+ test and story), `src/i18n/en.json`, `e2e/import.spec.ts`, `e2e/quality.spec.ts`, `e2e/helpers.ts`

**Interfaces:**

- Consumes: Task 2's `Engine.canRunFast` and `analyse(..., { allowSlow })`.
- Produces: `ProjectStore.canRunFast(): Promise<boolean>`; `process(source)` passes `{ allowSlow: source.allowSlow }` to `analyse`; a `Problem.retry` keeps the source, and so its `allowSlow`. `ProcessingPanel` takes `slow?: boolean` and shows `processing.slow` in place of `processing.wait`; the processing page passes `job.source.allowSlow`.
- `ImportPage`: choosing a file that `isAudioFile` and getting `canRunFast() === false` stores the file and shows `<Notice title={t('import.slow.title')}>` with "Make it anyway" (primary, starts `process({ ...fromFile(file), allowSlow: true })`) and "Choose another file" (`FileButton`, goes through the same check). Other files, and recordings with WebGPU, start as today.

- [ ] **Step 1: Failing tests.** `ImportPage.test.tsx`: `warns before making a score slowly` (audio file, `canRunFast` false: notice with the exact title and text, `process` not called); `makes it anyway when asked` (clicking "Make it anyway" calls `process` with `allowSlow: true`); `asks again for another recording` (choosing another audio file from the notice shows the notice, `process` not called); `opens sheet music without asking` (a `.musicxml` file with `canRunFast` false calls `process` at once); `starts at once with WebGPU`. `ProcessingPanel.test.tsx`: `says it may take a long time when slow`. A test in the provider's tests: `keeps the slow way when trying again` (a failure after `allowSlow` gives a `retry` with `allowSlow: true`). `e2e/import.spec.ts`: `makes a score slowly after the warning` (`?gpu=none`: drop the test recording, see the notice, click "Make it anyway", see "This may take a long time", reach review). `e2e/quality.spec.ts`: add the screen `slow` (the notice shown) to the checked screens.
- [ ] **Step 2:** They fail.
- [ ] **Step 3:** Implement as in Interfaces, with the exact texts in `en.json`, and the new `failure.unsupported.text`. Add a story `WithSlowNotice` for the import page if it has stories, and `Slow` for `ProcessingPanel`.
- [ ] **Step 4:** All checks pass: `npm run format && npm run lint && npm run typecheck && npm test && npm run e2e`.
- [ ] **Step 5:** Check Figma and the code match (texts, variant names, states), then commit "Warn before making a score slowly, and let people go ahead".
