import type { FailureReason } from '@/processing/engine/types';

/** Failures where the same song may work a second time. Their text is in en.json. */
export const WORTH_RETRYING: ReadonlySet<FailureReason> = new Set(['download', 'song-download', 'failed']);
