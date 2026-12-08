import type { ScoreEditor } from '@/app/pages/edit/useScoreEditor';
import { useOpenProject } from '@/core/project/projectStore';
import { REST_MARKS } from '@/core/score/edit';
import type { Finger, Loudness, Mark, Span } from '@/core/score/types';
import { EditorTool } from '@/design-system/components/editor/EditorTool/EditorTool';
import { ToolGroup } from '@/design-system/components/editor/ToolGroup/ToolGroup';
import { useT } from '@/i18n/useT';

type Symbol = { mark: Mark } | { finger: Finger } | { loudness: Loudness } | { span: Span };

const marks = (...names: Mark[]) => names.map((mark): Symbol => ({ mark }));
const GROUPS: [name: 'pauses' | 'accents' | 'bowing' | 'fingering' | 'loudness' | 'gradual', symbols: Symbol[]][] = [
  ['pauses', marks('hold', 'breath', 'break')],
  ['accents', marks('staccato', 'tenuto', 'accent')],
  ['bowing', [...marks('down-bow', 'up-bow'), { span: 'slur' }, ...marks('trill', 'pizz', 'arco')]],
  ['fingering', ([0, 1, 2, 3, 4] as const).map((finger) => ({ finger }))],
  ['loudness', (['pp', 'p', 'mp', 'mf', 'f', 'ff'] as const).map((loudness) => ({ loudness }))],
  ['gradual', [{ span: 'crescendo' }, { span: 'diminuendo' }]],
];

/** Symbols for the selected note or rest. Choosing one adds it, and choosing it again removes it. */
export function SymbolPalette({ editor }: { editor: ScoreEditor }) {
  const t = useT();
  const { score } = useOpenProject();
  const { item, note } = editor;
  const isLast = note && note.start === score.notes.at(-1)?.start;

  const tool = (symbol: Symbol) => {
    if ('mark' in symbol) {
      const { mark } = symbol;
      return {
        icon: mark,
        selected: Boolean(item?.marks?.includes(mark)),
        disabled: !note && !REST_MARKS.has(mark),
        onClick: () => editor.toggleMark(mark),
      };
    }
    if ('finger' in symbol) {
      const { finger } = symbol;
      return {
        icon: `finger-${finger}` as const,
        selected: note?.finger === finger,
        disabled: !note,
        onClick: () => void editor.setFinger(finger),
      };
    }
    if ('loudness' in symbol) {
      const { loudness } = symbol;
      return {
        icon: loudness,
        selected: note?.loudness === loudness,
        disabled: !note,
        onClick: () => editor.setLoudness(loudness),
      };
    }
    const { span } = symbol;
    return {
      icon: span,
      selected: note?.spans?.[span] !== undefined,
      disabled: !note || isLast,
      onClick: () => editor.toggleSpan(span),
    };
  };

  return (
    <div className="tool-groups">
      {GROUPS.map(([name, symbols]) => {
        const half = name === 'pauses' || name === 'accents';
        return (
          <ToolGroup key={name} label={t(`symbols.${name}`)} columns={half ? 3 : 6} half={half}>
            {symbols.map((symbol) => {
              const props = tool(symbol);
              return <EditorTool key={props.icon} label={t(`symbol.${props.icon}`)} {...props} />;
            })}
          </ToolGroup>
        );
      })}
    </div>
  );
}
