import { EngineError, type FailureReason } from '@/core/engine/types';
import odeToJoy from '../../../e2e/fixtures/ode-to-joy.musicxml?raw';
import type { SheetReader } from './types';

const FAILURES: Record<string, FailureReason> = {
  'no-music': 'no-music',
  unreadable: 'unreadable',
  'too-large': 'too-large',
  download: 'reading-download',
};

/**
 * Stands in for homr-web in end-to-end tests, which use ?sheet= to choose an outcome: ok, hard, slow or a failure.
 * Only the e2e build includes it.
 */
export const e2eSheetReader: SheetReader = {
  async read(files, onUpdate, signal) {
    const scenario = new URLSearchParams(location.search).get('sheet') ?? 'ok';
    const pause = scenario === 'slow' ? 250 : 5;
    const step = async () => {
      await new Promise((resolve) => setTimeout(resolve, pause));
      signal.throwIfAborted();
    };
    for (const done of [0, 50, 100]) {
      onUpdate({ step: 'tools', done: done * 1e6, total: 100e6 });
      await step();
    }
    if (scenario === 'download') throw new EngineError('reading-download');
    if (FAILURES[scenario]) throw new EngineError(FAILURES[scenario]);
    const pages = Math.max(2, files.length);
    // As homr-web does: reading starts without a total, and a page is reported once it is read.
    onUpdate({ step: 'pages', done: 0, total: 0 });
    for (let done = 1; done <= pages; done++) {
      await step();
      onUpdate({ step: 'pages', done, total: pages });
    }
    await step();
    return { musicXml: odeToJoy, hardToRead: scenario === 'hard' };
  },
};
