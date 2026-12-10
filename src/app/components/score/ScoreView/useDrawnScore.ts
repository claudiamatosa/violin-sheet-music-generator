import type { GraphicalNote, OpenSheetMusicDisplay } from 'opensheetmusicdisplay';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { WHOLE } from '@/core/score/ticks';
import { drawable } from './drawable';
import { sizeFor } from './expectedHeight';

export interface DrawnItem {
  /** Written position in ticks. */
  start: number;
  end: number;
  isRest: boolean;
  element: SVGGElement;
}

/** Where a bar was drawn, in pixels from the top left of the score. */
export interface DrawnMeasure {
  start: number;
  end: number;
  left: number;
  right: number;
  /** Where music can start, after any clef, key and time signature. */
  inner: number;
  /** The top line of the staff, and the distance between lines. */
  top: number;
  gap: number;
}

export interface DrawnScore {
  items: DrawnItem[];
  measures: DrawnMeasure[];
}

interface DrawOptions {
  /** Show only these bars, counted from 1. */
  firstBar?: number;
  lastBar?: number;
  zoom?: number;
  /** Draw empty bars one by one, instead of joining them into one long rest. */
  everyBar?: boolean;
  /** Centre the music when one line does not fill the width. */
  centred?: boolean;
  /** About how tall the score will be at a width, so that what is below does not move when it is drawn. */
  expectHeight?: (width: number) => number;
}

/** The library's units, at full size. */
const PIXELS = 10;

/** Tries twice, because a connection can drop for a moment, and leaving the page stops what is loading. */
async function loadLibrary() {
  const load = () => import('opensheetmusicdisplay');
  return load().catch(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return load();
  });
}

/** Draws the score inside `host`, and again when the notes or the space for them change. */
export function useDrawnScore(
  musicXml: string,
  { firstBar, lastBar, zoom = 1, everyBar = false, centred = false, expectHeight }: DrawOptions,
) {
  const host = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<DrawnScore>({ items: [], measures: [] });
  const [width, setWidth] = useState(0);
  const [failure, setFailure] = useState<{ error: unknown }>();
  // Shows the crash page, which starts the app again. A tab left open since an older version needs that.
  if (failure) throw failure.error;

  // Before the first paint, so the empty space is never seen changing.
  useLayoutEffect(() => {
    const { current } = host;
    if (current && expectHeight && !current.firstChild)
      current.style.minHeight = `${expectHeight(current.clientWidth)}px`;
  });

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(host.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!width) return;
    let stale = false;
    void (async () => {
      const { OpenSheetMusicDisplay } = await loadLibrary();
      const sheet = document.createElement('div');
      sheet.style.width = `${width}px`;
      const ink = getComputedStyle(document.documentElement).getPropertyValue('--score-ink').trim();
      const osmd = new OpenSheetMusicDisplay(sheet, {
        autoResize: false,
        backend: 'svg',
        drawTitle: false,
        drawPartNames: false,
        defaultColorMusic: ink || undefined,
        autoBeam: true,
        autoGenerateMultipleRestMeasuresFromRestMeasures: !everyBar,
        ...(firstBar && { drawFromMeasureNumber: firstBar }),
        ...(lastBar && { drawUpToMeasureNumber: lastBar }),
      });
      await osmd.load(drawable(musicXml));
      const target = host.current;
      if (stale || !target) return;
      // Holding the height stops the page from scrolling away while the score is empty.
      target.style.height = `${target.offsetHeight}px`;
      // The library measures text while drawing, so the sheet must be on the page.
      target.replaceChildren(sheet);
      osmd.zoom = sizeFor(width) * zoom;
      osmd.render();
      target.style.height = '';
      target.style.minHeight = '';
      const score = readDrawing(osmd);
      setDrawn(centred ? centre(score, sheet, width) : score);
    })().catch((error) => {
      if (!stale) setFailure({ error });
    });
    return () => {
      stale = true;
    };
  }, [musicXml, firstBar, lastBar, width, zoom, everyBar, centred]);

  return { host, drawn };
}

/** Moves the sheet, and the recorded places with it, so that the space on both sides is the same. */
function centre(score: DrawnScore, sheet: HTMLElement, width: number): DrawnScore {
  if (!score.measures.length) return score;
  const left = Math.min(...score.measures.map((m) => m.left));
  const right = Math.max(...score.measures.map((m) => m.right));
  const by = (width - right - left) / 2;
  sheet.style.transform = `translateX(${by}px)`;
  const measures = score.measures.map((m) => ({
    ...m,
    left: m.left + by,
    right: m.right + by,
    inner: m.inner + by,
  }));
  return { ...score, measures };
}

function readDrawing(osmd: OpenSheetMusicDisplay): DrawnScore {
  const score: DrawnScore = { items: [], measures: [] };
  const gap = PIXELS * osmd.zoom;
  for (const [measure] of osmd.GraphicSheet.MeasureList) {
    if (!measure) continue;
    const { parentSourceMeasure: source, PositionAndShape: shape } = measure;
    const joined = source.multipleRestMeasures || 1;
    // The first of several joined bars stands for all of them.
    if (source.isReducedToMultiRest && !source.multipleRestMeasures) continue;
    const start = Math.round(source.AbsoluteTimestamp.RealValue * WHOLE);
    const left = shape.AbsolutePosition.x * gap;
    score.measures.push({
      start,
      end: start + joined * Math.round(source.Duration.RealValue * WHOLE),
      left,
      right: left + shape.Size.width * gap,
      inner: left + measure.beginInstructionsWidth * gap,
      top: shape.AbsolutePosition.y * gap,
      gap,
    });
    for (const entry of measure.staffEntries) {
      for (const voice of entry.graphicalVoiceEntries) {
        for (const note of voice.notes as (GraphicalNote & { getSVGGElement?(): SVGGElement | null })[]) {
          const element = note.getSVGGElement?.();
          // Grace notes are drawn at the time of the note they lead into, and are part of it.
          if (!element || note.sourceNote.IsGraceNote) continue;
          const at = Math.round(note.sourceNote.getAbsoluteTimestamp().RealValue * WHOLE);
          const end = at + Math.round(note.sourceNote.Length.RealValue * WHOLE);
          score.items.push({ start: at, end, isRest: note.sourceNote.isRest(), element });
        }
      }
    }
  }
  return score;
}
