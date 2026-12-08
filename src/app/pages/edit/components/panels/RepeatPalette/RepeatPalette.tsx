import type { ScoreEditor } from '@/app/pages/edit/useScoreEditor';
import { useOpenProject } from '@/core/project/projectStore';
import { measureOf } from '@/core/score/edit';
import type { Jump, MeasureSign, ScoreItem } from '@/core/score/types';
import { EditorTool } from '@/design-system/components/editor/EditorTool/EditorTool';
import { ToolGroup } from '@/design-system/components/editor/ToolGroup/ToolGroup';
import { useT } from '@/i18n/useT';

const REPEATS = ['repeat-start', 'repeat-end', 'ending-1', 'ending-2'] as const;
const BAR_LINES = ['double-bar', 'final-bar'] as const;
const PLACES = ['segno', 'coda'] as const;
/** Printed the same in every language. */
const JUMPS: [Jump, string][] = [
  ['to-coda', 'To Coda'],
  ['fine', 'Fine'],
  ['dc', 'D.C.'],
  ['ds', 'D.S.'],
  ['dc-al-fine', 'D.C. al Fine'],
  ['dc-al-coda', 'D.C. al Coda'],
  ['ds-al-fine', 'D.S. al Fine'],
  ['ds-al-coda', 'D.S. al Coda'],
];

/** Symbols for the measure of the selected note or rest, which say what order to play in. */
export function RepeatPalette({ editor, item }: { editor: ScoreEditor; item: ScoreItem }) {
  const t = useT();
  const { score } = useOpenProject();
  const measure = measureOf(score, item);
  const signs = score.signs?.[measure] ?? [];
  const tool = (sign: MeasureSign) => ({
    label: t(`sign.${sign}`),
    selected: signs.includes(sign),
    onClick: () => editor.toggleSign(sign),
  });
  const withIcon = (sign: Exclude<MeasureSign, Jump>) => <EditorTool key={sign} icon={sign} {...tool(sign)} />;
  return (
    <>
      <div className="tool-groups">
        <ToolGroup label={t('repeats.repeats')} columns={4}>
          {REPEATS.map(withIcon)}
        </ToolGroup>
        <ToolGroup label={t('repeats.barLines')} columns={2} half>
          {BAR_LINES.map(withIcon)}
        </ToolGroup>
        <ToolGroup label={t('repeats.places')} columns={2} half>
          {PLACES.map(withIcon)}
        </ToolGroup>
        <ToolGroup label={t('repeats.jumps')} columns={2}>
          {JUMPS.map(([sign, text]) => (
            <EditorTool key={sign} text={text} {...tool(sign)} />
          ))}
        </ToolGroup>
      </div>
      <p>{t('repeats.hint', { measure: measure + 1 })}</p>
    </>
  );
}
