import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { BeatMarker } from '@/app/components/playback/BeatMarker/BeatMarker';
import { SectionMarks } from '@/app/components/playback/SectionMarks/SectionMarks';
import { anchorAt, measureAt, type Point, placeAt, positionAt } from '@/app/components/score/ScoreView/geometry';
import { highlight, keepInView } from '@/app/components/score/ScoreView/highlight';
import { useAnchors } from '@/app/components/score/ScoreView/useAnchors';
import { type DrawnItem, useDrawnScore } from '@/app/components/score/ScoreView/useDrawnScore';
import { ScoreDraft } from '@/app/pages/edit/components/score/ScoreDraft/ScoreDraft';
import { SpanHandle } from '@/app/pages/edit/components/score/SpanHandle/SpanHandle';
import { useItemText } from '@/app/pages/edit/useItemText';
import { MIDDLE_LINE, type ScoreEditor, stepFor } from '@/app/pages/edit/useScoreEditor';
import { useOpenProject } from '@/core/project/projectStore';
import { beatAt } from '@/core/score/bars';
import { endOf } from '@/core/score/items';
import { shiftPitch, staffPlace } from '@/core/score/spelling';
import type { Span } from '@/core/score/types';
import { useT } from '@/i18n/useT';
import '@/app/components/score/ScoreView/ScoreView.css';
import './EditableScore.css';

interface EditableScoreProps {
  editor: ScoreEditor;
  zoom: number;
  /** Written position being played, in sixteenths. */
  playing?: number;
  /** Mark the beat being played. */
  beatMarker?: boolean;
  /** The part that repeats, in ticks. */
  marked?: { from: number; to: number };
}

/** A press that may turn into a drag. */
interface Press {
  from: Point;
  /** What was pressed, if anything. */
  start?: number;
  canDrag: boolean;
  moved: boolean;
}

interface Drag {
  by: Point;
  steps: number;
  start: number;
}

/** Movement smaller than this is a click, in pixels. */
const STILL = 4;
/** Sideways movement before a drag also changes the time, so small slips only change the pitch. */
const SIDEWAYS = 14;

/** The score, where notes can be chosen, dragged and placed with a pointer or the keyboard. */
export function EditableScore({ editor, zoom, playing, beatMarker = true, marked }: EditableScoreProps) {
  const t = useT();
  const text = useItemText();
  const { project, score, musicXml } = useOpenProject();
  const { host, drawn } = useDrawnScore(musicXml, { zoom, everyBar: true });
  const { item, note, draft } = editor;
  const canvas = useRef<HTMLDivElement>(null);
  const press = useRef<Press>(undefined);
  const [drag, setDrag] = useState<Drag>();
  const anchors = useAnchors(drawn, canvas);

  const selectedStart = item?.start;
  const selectedEnd = item && endOf(item);
  useEffect(() => {
    if (selectedStart === undefined || selectedEnd === undefined) return;
    const chosen = drawn.items.filter((i) => i.start >= selectedStart && i.start < selectedEnd);
    const clear = chosen.map(({ element }) => highlight(element, 'selected'));
    if (chosen[0]) keepInView(chosen[0].element);
    return () => {
      for (const undo of clear) undo();
    };
  }, [drawn, selectedStart, selectedEnd]);

  const isSounding = (i: DrawnItem) => playing !== undefined && !i.isRest && i.start <= playing && playing < i.end;
  const sounding = drawn.items.find(isSounding)?.element;
  useEffect(() => {
    if (!sounding) return;
    const clear = highlight(sounding, 'current');
    keepInView(sounding);
    return clear;
  }, [sounding]);

  // The drawing follows a drag. The score itself only changes when it ends.
  useEffect(() => {
    if (!drag || selectedStart === undefined || selectedEnd === undefined) return;
    const items = drawn.items.filter((i) => i.start >= selectedStart && i.start < selectedEnd);
    const scale = items[0]?.element.getScreenCTM()?.a || 1;
    // With the box behind each one.
    const moving = items.flatMap(({ element }) => [element, element.previousElementSibling as SVGElement]);
    for (const element of moving) element.style.transform = `translate(${drag.by.x / scale}px, ${drag.by.y / scale}px)`;
    return () => {
      for (const element of moving) element.style.transform = '';
    };
  }, [drag, drawn, selectedStart, selectedEnd]);

  const pointOf = (event: PointerEvent): Point => {
    const origin = canvas.current!.getBoundingClientRect();
    return { x: event.clientX - origin.left, y: event.clientY - origin.top };
  };
  const aimDraft = (point: Point) => {
    const measure = measureAt(drawn, point);
    if (!draft || !measure) return;
    const step = stepFor({ start: 0, length: draft.length });
    editor.moveDraft({ start: positionAt(measure, anchors, point.x, step), place: placeAt(measure, point.y) });
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const from = pointOf(event);
    if (draft) {
      press.current = { from, canDrag: false, moved: false };
      return aimDraft(from);
    }
    const measure = measureAt(drawn, from);
    const start = measure && anchorAt(measure, anchors, from.x)?.start;
    const isSelected =
      start !== undefined && selectedStart !== undefined && start >= selectedStart && start < selectedEnd!;
    // A finger on the score usually means scrolling, so touch drags only what is already selected.
    const canDrag = start !== undefined && (isSelected || event.pointerType !== 'touch');
    if (canDrag && !isSelected) editor.select(start);
    press.current = { from, start, canDrag, moved: false };
  };

  const onPointerMove = (event: PointerEvent) => {
    const point = pointOf(event);
    if (draft) return aimDraft(point);
    const { current } = press;
    if (!current) return;
    const by = { x: point.x - current.from.x, y: point.y - current.from.y };
    if (!current.moved) {
      if (Math.hypot(by.x, by.y) < STILL) return;
      current.moved = true;
      if (current.canDrag) canvas.current!.setPointerCapture?.(event.pointerId);
    }
    const measure = measureAt(drawn, point) ?? measureAt(drawn, current.from);
    if (!current.canDrag || !item || !measure) return;
    const isSideways = Math.abs(by.x) > SIDEWAYS;
    setDrag({
      by: { x: isSideways ? by.x : 0, y: note ? by.y : 0 },
      steps: note ? Math.round((-2 * by.y) / measure.gap) : 0,
      start: isSideways
        ? positionAt(measure, anchors, point.x, stepFor({ start: 0, length: item.length }))
        : item.start,
    });
  };

  const onPointerUp = () => {
    const { current } = press;
    press.current = undefined;
    setDrag(undefined);
    if (!current) return;
    if (draft) return editor.addDraft();
    if (drag) return editor.move(drag.steps, drag.start);
    if (!current.moved) editor.select(current.start);
  };

  const cancel = () => {
    press.current = undefined;
    setDrag(undefined);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const sideways = { ArrowLeft: -1, ArrowRight: 1 }[event.key] as 1 | -1 | undefined;
    const upwards = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (event.metaKey || event.ctrlKey) return;
    if (draft) {
      if (sideways) editor.moveDraft({ start: draft.start + sideways * stepFor(draft) });
      else if (upwards) editor.moveDraft({ place: draft.place + upwards });
      else if (event.key === 'Enter' || event.key === ' ') editor.addDraft(true);
      else if (event.key === 'Escape') editor.stopAdding();
      else return;
    } else if (sideways) {
      if (event.altKey) editor.moveInTime(sideways);
      else editor.selectNext(sideways);
    } else if (upwards && item) editor.move(upwards, item.start);
    else if (event.key === 'Delete' || event.key === 'Backspace') editor.remove();
    else if (event.key === 'Escape') {
      cancel();
      editor.select(undefined);
    } else return;
    event.preventDefault();
  };

  /** Slurs curve below notes whose stems all point up. */
  const isBelow = (from: number, to: number) =>
    score.notes
      .filter((n) => n.start >= from && n.start <= to)
      .every((n) => staffPlace(n.midi, score.key.fifths, n.alter) < MIDDLE_LINE);

  const selected = anchors.find((a) => a.start === selectedStart);
  const spans = Object.entries(note?.spans ?? {}) as [Span, number][];
  const dragged = note && drag && (drag.steps ? shiftPitch(note, drag.steps, score.key.fifths) : note);

  return (
    <div className="editable-score">
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: an application handles its own input. */}
      <div
        ref={canvas}
        className={`editable-score__canvas ${draft ? 'editable-score__canvas--adding' : ''}`}
        role="application"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys work on the score itself.
        tabIndex={0}
        aria-label={t('edit.score', { title: project.title })}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={cancel}
        onKeyDown={onKeyDown}
      >
        <div ref={host} className="score-view" aria-hidden="true" />
        {selected && !draft && (
          <span
            className="editable-score__grip"
            style={{ left: selected.x, top: selected.top, height: selected.bottom - selected.top }}
          />
        )}
        {selected && dragged && (
          <strong
            className="editable-score__label"
            style={{ left: selected.x + drag.by.x, top: selected.top + drag.by.y }}
          >
            {text.pitch(dragged.midi, dragged.alter)}
          </strong>
        )}
        {marked && <SectionMarks {...marked} measures={drawn.measures} />}
        {beatMarker && playing !== undefined && (
          <BeatMarker position={playing} measures={drawn.measures} anchors={anchors} beat={beatAt(score, playing)} />
        )}
        {draft && <ScoreDraft draft={draft} measures={drawn.measures} anchors={anchors} />}
        {!drag &&
          spans.map(([span, end]) => {
            const last = anchors.find((a) => a.start === end);
            if (!last) return null;
            return (
              <SpanHandle
                key={span}
                x={last.x}
                y={span === 'slur' && !isBelow(note!.start, end) ? last.top - 8 : last.bottom + 10}
                onDrop={(by) => {
                  const point = { x: last.x + by.x, y: (last.top + last.bottom) / 2 + by.y };
                  const measure = measureAt(drawn, point);
                  if (measure) editor.endSpanAt(span, positionAt(measure, anchors, point.x, 1));
                }}
              />
            );
          })}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {item && text.describe(item)}
      </p>
    </div>
  );
}
