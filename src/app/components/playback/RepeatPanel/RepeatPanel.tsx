import type { Repeat } from '@/app/hooks/useScorePlayback';
import { useOpenProject } from '@/core/project/projectStore';
import type { Section } from '@/core/score/section';
import { EditorStepper } from '@/design-system/components/editor/EditorStepper/EditorStepper';
import { Choice } from '@/design-system/components/forms/Choice/Choice';
import { useT } from '@/i18n/useT';

const CHOICES = ['off', 'whole', 'section'] as const;

/** Plays the whole piece, or some of the measures, again and again. */
export function RepeatPanel({ repeat }: { repeat: Repeat }) {
  const t = useT();
  const { score } = useOpenProject();
  const { kind, section, choose, changeSection } = repeat;
  const { first, last } = section;
  const step = (change: Partial<Section>) => () => changeSection({ ...section, ...change });
  return (
    <section className="panel">
      <h2>{t('repeat.title')}</h2>
      <Choice
        label={t('repeat.title')}
        layout="list"
        options={CHOICES.map((value) => ({ value, label: t(`repeat.${value}`) }))}
        value={kind}
        onChange={choose}
      />
      {kind === 'section' && (
        <>
          <EditorStepper
            label={t('repeat.first')}
            value={t('repeat.measure', { measure: first + 1 })}
            less={{
              icon: 'minus',
              label: t('repeat.firstEarlier'),
              disabled: first === 0,
              onClick: step({ first: first - 1 }),
            }}
            more={{
              icon: 'plus',
              label: t('repeat.firstLater'),
              disabled: first === last,
              onClick: step({ first: first + 1 }),
            }}
          />
          <EditorStepper
            label={t('repeat.last')}
            value={t('repeat.measure', { measure: last + 1 })}
            less={{
              icon: 'minus',
              label: t('repeat.lastEarlier'),
              disabled: last === first,
              onClick: step({ last: last - 1 }),
            }}
            more={{
              icon: 'plus',
              label: t('repeat.lastLater'),
              disabled: last === score.measures - 1,
              onClick: step({ last: last + 1 }),
            }}
          />
          <p>{t('repeat.hint')}</p>
        </>
      )}
    </section>
  );
}
