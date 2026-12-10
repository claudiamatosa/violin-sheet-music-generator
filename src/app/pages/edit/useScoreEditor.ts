import { useState } from 'react';
import { useOpenProject, useProjectStore } from '@/core/project/projectStore';
import { totalLength } from '@/core/score/bars';
import {
  dotted,
  type Edit,
  endSpanAt,
  measureOf,
  moveSpanEnd,
  moveTo,
  place,
  remove,
  removeTuplet,
  setFinger,
  setLength,
  setLoudness,
  setPitch,
  toggleMark,
  toggleSign,
  toggleSpan,
  toggleTie,
  tupletAt,
} from '@/core/score/edit';
import { isNote, itemAt, itemsOf } from '@/core/score/items';
import { leavesRecording } from '@/core/score/performance';
import { isPlayable, pitchAt, shiftPitch, spell, staffPlace } from '@/core/score/spelling';
import { SIXTEENTH } from '@/core/score/ticks';
import type { Alter, Finger, Loudness, Mark, MeasureSign, ScoreItem, Span } from '@/core/score/types';
import { useT } from '@/i18n/useT';

/** A note or rest that is being placed but is not in the score yet. */
export interface Draft {
  kind: 'note' | 'rest';
  start: number;
  length: number;
  /** Height on the staff, as in staffPlace. */
  place: number;
  /** Chosen accidental. Without one, the key decides. */
  alter?: Alter;
}

/** These end a measure without changing what comes next. */
const BAR_LINES: ReadonlySet<MeasureSign> = new Set<MeasureSign>(['double-bar', 'final-bar']);

export const MIDDLE_LINE = 4 * 7 + 6;

/** The smallest move that makes sense for something this long. */
/** Keys move notes by an eighth, or by a sixteenth where the note needs it. */
export const stepFor = ({ start, length }: { start: number; length: number }) =>
  length % (2 * SIXTEENTH) || start % (2 * SIXTEENTH) ? SIXTEENTH : 2 * SIXTEENTH;

export function draftPitch({ place, alter }: Draft, fifths: number) {
  const inKey = pitchAt(place, fifths);
  return alter === undefined ? inKey : { midi: inKey.midi - inKey.alter + alter, alter };
}

/** Everything the toolbar, panel, keyboard and dragging can do to the score. */
export function useScoreEditor() {
  const t = useT();
  const { changeScore, changeSettings, ...store } = useProjectStore();
  const { project, score } = useOpenProject();
  const follows = Boolean(project.settings.followScore);
  const { fifths } = score.key;
  const [position, setPosition] = useState<number>();
  const [draft, setDraft] = useState<Draft>();
  const [message, setMessage] = useState<string>();
  /** The last change moved the score away from the recording. */
  const [offersBacking, setOffersBacking] = useState(false);
  const item = draft || position === undefined ? undefined : itemAt(score, position);
  const note = item && isNote(item) ? item : undefined;
  /** The tuplet the selected item is in: its place and length stay as written. */
  const tuplet = item && tupletAt(score, item.start);

  /** What an edit cost the notes around it. */
  const cost = ({ removed, shortened }: Edit) => {
    if (removed && shortened) return t('message.removedAndShortened', { removed, shortened });
    if (removed) return t('message.removed', { count: removed });
    return shortened ? t('message.shortened', { count: shortened }) : undefined;
  };
  const apply = (edit: Edit, text?: string, leavesRecording = false) => {
    if (edit.score === score) return;
    changeScore(edit.score);
    setPosition(edit.at);
    setMessage(text ?? cost(edit));
    setOffersBacking(leavesRecording && !follows);
  };
  const select = (next?: number) => {
    setPosition(next);
    setMessage(undefined);
  };

  return {
    item,
    note,
    tuplet,
    draft,
    message,
    offersBacking: Boolean(message) && offersBacking,
    /** Rearranges the recordings to match the score. */
    adjustBacking: () => {
      changeSettings({ followScore: true });
      setMessage(t('message.adjusted'));
      setOffersBacking(false);
    },
    select,

    /** Goes to the next or previous note or rest. */
    selectNext: (by: 1 | -1) => {
      const items = itemsOf(score);
      const now = item ? items.indexOf(items.find((i) => i.start === item.start)!) : by > 0 ? -1 : items.length;
      const next = items[now + by];
      if (next) select(next.start);
    },

    /** Moves the selected item by lines and spaces, and to another place in time. */
    move: (steps: number, start: number) => {
      if (!item) return;
      const pitch = note && steps ? shiftPitch(note, steps, fifths) : undefined;
      const moved: ScoreItem = { ...item, ...pitch };
      if (start !== item.start) apply(moveTo(score, moved, start));
      else if (note && pitch && pitch.midi !== note.midi) apply(setPitch(score, note, pitch));
    },
    moveInTime: (by: 1 | -1) => {
      if (!item) return;
      const edit = moveTo(score, item, item.start + by * stepFor(item));
      if (edit.at !== item.start) apply(edit);
    },

    /** Turns the tuplet of the selected item into plain notes, as long as they are drawn. */
    removeTuplet: () => {
      if (tuplet) apply(removeTuplet(score, tuplet));
    },

    setLength: (length: number) => {
      if (draft) setDraft({ ...draft, length });
      else if (item && item.length !== length) apply(setLength(score, item, length));
    },
    toggleDot: () => {
      const length = dotted((draft ?? item)!.length);
      if (!length) return;
      if (draft) setDraft({ ...draft, length });
      else apply(setLength(score, item!, length));
    },
    setAccidental: (alter: Alter) => {
      if (draft) return setDraft({ ...draft, alter: draft.alter === alter ? undefined : alter });
      if (!note) return;
      const now = spell(note.midi, fifths, note.alter);
      const midi = note.midi - now.alter + alter;
      if (now.alter !== alter && isPlayable(midi)) apply(setPitch(score, note, { midi, alter }));
    },
    toggleTie: () => note && apply(toggleTie(score, note)),
    remove: () => note && apply(remove(score, note), t('message.deleted')),

    toggleMark: (mark: Mark) => {
      if (!item) return;
      const leaves = !item.marks?.includes(mark) && (mark === 'hold' || mark === 'break');
      apply(
        toggleMark(score, item, mark),
        leaves ? t(follows ? 'message.follows' : 'message.pause') : undefined,
        leaves,
      );
    },
    setFinger: (finger: Finger) => note && apply(setFinger(score, note, finger)),
    setLoudness: (loudness: Loudness) => {
      if (!note) return;
      const isNew = note.loudness !== loudness;
      const text = isNew ? t('message.loudness', { name: t(`symbol.${loudness}`) }) : undefined;
      apply(setLoudness(score, note, loudness), text);
    },
    toggleSpan: (span: Span) => {
      if (!note) return;
      const isNew = note.spans?.[span] === undefined;
      apply(toggleSpan(score, note, span), isNew && span === 'slur' ? t('message.slur') : undefined);
    },
    moveSpanEnd: (span: Span, by: 1 | -1) => note && apply(moveSpanEnd(score, note, span, by)),
    endSpanAt: (span: Span, start: number) => note && apply(endSpanAt(score, note, span, start)),

    toggleSign: (sign: MeasureSign) => {
      if (!item) return;
      const edit = toggleSign(score, item, sign);
      const isNew = edit.score.signs?.[measureOf(score, item)]?.includes(sign);
      const leaves = Boolean(isNew) && leavesRecording(edit.score) && !BAR_LINES.has(sign);
      apply(edit, leaves ? t(follows ? 'message.follows' : 'message.order') : undefined, leaves);
    },

    /** Starts placing notes or rests, until stopAdding. */
    startAdding: (kind: Draft['kind']) => {
      if (draft?.kind === kind) return;
      setMessage(undefined);
      setDraft({
        kind,
        start: draft?.start ?? item?.start ?? score.notes[0]?.start ?? 0,
        length: draft?.length ?? (item && dotted(item.length) ? item.length : 4 * SIXTEENTH),
        place: draft?.place ?? (note ? staffPlace(note.midi, fifths, note.alter) : MIDDLE_LINE),
      });
    },
    moveDraft: (to: Partial<Pick<Draft, 'start' | 'place'>>) => {
      if (!draft) return;
      const next = { ...draft, ...to };
      const total = totalLength(score);
      if (next.start < 0 || next.start >= total || !isPlayable(draftPitch(next, fifths).midi)) return;
      if (next.start !== draft.start || next.place !== draft.place) setDraft(next);
    },
    /** Writes the draft into the score and stays ready for another, which can start where this one ends. */
    addDraft: (moveOn = false) => {
      if (!draft) return;
      const { kind, start, length } = draft;
      const edit = place(score, kind === 'rest' ? { start, length } : { start, length, ...draftPitch(draft, fifths) });
      const next = start + length;
      if (moveOn && next < totalLength(score)) setDraft({ ...draft, start: next });
      apply(edit, cost(edit) ?? (kind === 'rest' ? t('message.restAdded') : undefined));
    },
    stopAdding: () => {
      setDraft(undefined);
      setMessage(undefined);
    },

    undo: () => {
      store.undo();
      setMessage(undefined);
    },
    redo: () => {
      store.redo();
      setMessage(undefined);
    },
  };
}

export type ScoreEditor = ReturnType<typeof useScoreEditor>;
