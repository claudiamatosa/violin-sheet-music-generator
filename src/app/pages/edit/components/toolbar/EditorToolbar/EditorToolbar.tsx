import type { ScoreEditor } from '@/app/pages/edit/useScoreEditor';
import { useOpenProject } from '@/core/project/projectStore';
import { canTie, dotted, tupletAt } from '@/core/score/edit';
import { VALUES } from '@/core/score/items';
import { spell } from '@/core/score/spelling';
import type { Alter } from '@/core/score/types';
import { EditorTool } from '@/design-system/components/editor/EditorTool/EditorTool';
import { useT } from '@/i18n/useT';
import './EditorToolbar.css';

const LENGTHS = [
  [3840, 'whole', 'rest-whole'],
  [1920, 'half', 'rest-half'],
  [960, 'quarter', 'rest'],
  [480, 'eighth', 'rest-eighth'],
  [240, 'sixteenth', 'rest-sixteenth'],
] as const;
const ACCIDENTALS = [
  [-1, 'flat'],
  [0, 'natural'],
  [1, 'sharp'],
] as const;

export function EditorToolbar({ editor }: { editor: ScoreEditor }) {
  const t = useT();
  const { score, canUndo, canRedo } = useOpenProject();
  const { item, note, draft } = editor;
  const at = (draft ?? item)?.start;
  const tuplet = at === undefined ? undefined : tupletAt(score, at);
  // A note in a tuplet keeps its length, so the tuplet still adds up. A new one takes the length of what it replaces.
  const fixed = Boolean(tuplet);
  const real = (draft ?? item)?.length;
  // In a tuplet, the length as it is drawn: a triplet eighth is an eighth.
  const length = tuplet && real ? Math.round((real * tuplet.actual) / tuplet.normal) : real;
  const hasDot = Boolean(VALUES.find(([value]) => value === length)?.[2]);
  const plainLength = hasDot && length !== undefined ? (length * 2) / 3 : length;
  /** Lengths look like what they will change. */
  const isRest = draft ? draft.kind === 'rest' : Boolean(item && !note);
  const canAlter = note || draft?.kind === 'note';
  const alter: Alter | undefined = note ? spell(note.midi, score.key.fifths, note.alter).alter : draft?.alter;

  return (
    <section className="editor-toolbar" aria-label={t('edit.toolbar')}>
      <div>
        <EditorTool icon="undo" label={t('history.undo')} disabled={!canUndo} onClick={editor.undo} />
        <EditorTool icon="redo" label={t('history.redo')} disabled={!canRedo} onClick={editor.redo} />
      </div>
      <fieldset>
        <legend className="visually-hidden">{t('edit.mode')}</legend>
        <EditorTool icon="cursor" label={t('edit.select')} selected={!draft} onClick={editor.stopAdding} />
        <EditorTool
          icon="add-note"
          label={t('edit.addNote')}
          selected={draft?.kind === 'note'}
          onClick={() => editor.startAdding('note')}
        />
        <EditorTool
          icon="add-rest"
          label={t('edit.addRest')}
          selected={draft?.kind === 'rest'}
          onClick={() => editor.startAdding('rest')}
        />
      </fieldset>
      <fieldset>
        <legend className="visually-hidden">{t('edit.length')}</legend>
        {LENGTHS.map(([value, icon, restIcon]) => (
          <EditorTool
            key={value}
            icon={isRest ? restIcon : icon}
            label={t(`${isRest ? 'restLength' : 'length'}.${value}`)}
            selected={plainLength === value}
            disabled={!length || fixed}
            onClick={() => editor.setLength(value)}
          />
        ))}
        <EditorTool
          icon={isRest ? 'rest-dotted' : 'dotted'}
          label={t('edit.dotted')}
          selected={hasDot}
          disabled={!length || fixed || !dotted(length)}
          onClick={editor.toggleDot}
        />
      </fieldset>
      <fieldset>
        <legend className="visually-hidden">{t('edit.accidental')}</legend>
        {ACCIDENTALS.map(([value, icon]) => (
          <EditorTool
            key={value}
            icon={icon}
            label={t(`accidental.${value}`)}
            selected={alter === value}
            disabled={!canAlter}
            onClick={() => editor.setAccidental(value)}
          />
        ))}
      </fieldset>
      <div>
        <EditorTool
          icon="tie"
          label={t('edit.tie')}
          selected={Boolean(note?.tied)}
          disabled={!note || !canTie(score, note)}
          onClick={editor.toggleTie}
        />
        <EditorTool icon="delete" label={t('edit.delete')} disabled={!note} onClick={editor.remove} />
      </div>
    </section>
  );
}
