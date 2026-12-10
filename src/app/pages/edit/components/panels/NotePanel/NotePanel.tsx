import { useState } from 'react';
import { KeyboardHelp } from '@/app/pages/edit/components/messages/KeyboardHelp/KeyboardHelp';
import { RepeatPalette } from '@/app/pages/edit/components/panels/RepeatPalette/RepeatPalette';
import { SymbolPalette } from '@/app/pages/edit/components/panels/SymbolPalette/SymbolPalette';
import { useItemText } from '@/app/pages/edit/useItemText';
import type { ScoreEditor } from '@/app/pages/edit/useScoreEditor';
import { nextLength } from '@/core/score/edit';
import type { Span } from '@/core/score/types';
import { Button } from '@/design-system/components/actions/Button/Button';
import { EditorStepper } from '@/design-system/components/editor/EditorStepper/EditorStepper';
import { Tabs } from '@/design-system/components/navigation/Tabs/Tabs';
import { useT } from '@/i18n/useT';
import './NotePanel.css';

interface NotePanelProps {
  editor: ScoreEditor;
  /** Plays the score from a written position. */
  onPlayFrom: (position: number) => void;
}

/** Everything dragging can do, as buttons, with symbols on a second tab. */
export function NotePanel({ editor, onPlayFrom }: NotePanelProps) {
  const t = useT();
  const text = useItemText();
  const [tab, setTab] = useState<'details' | 'symbols' | 'repeats'>('details');
  const { item, note, tuplet } = editor;
  if (!item)
    return (
      <section className="panel note-panel" aria-labelledby="note-panel-title">
        <header>
          <h2 id="note-panel-title">{t('panel.none')}</h2>
          <p>{t('panel.noneHint')}</p>
        </header>
        <KeyboardHelp />
      </section>
    );

  const title = t(note ? 'panel.note' : 'panel.rest');
  const longer = nextLength(item.length, 1);
  const shorter = nextLength(item.length, -1);
  const spans = Object.entries(note?.spans ?? {}) as [Span, number][];
  const tupletName = tuplet && text.tupletName(tuplet.actual);
  const graces = note?.graces?.length ?? 0;
  return (
    <section className="panel note-panel" aria-labelledby="note-panel-title">
      <header>
        <h2 id="note-panel-title">{title}</h2>
        <p>
          {text.place(item.start)}
          {graces > 0 && ` · ${t('panel.graces', { count: graces })}`}
        </p>
      </header>
      <Tabs
        label={title}
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'details', label: t('panel.details') },
          { value: 'symbols', label: t('panel.symbols') },
          { value: 'repeats', label: t('panel.repeats') },
        ]}
      >
        {tab === 'repeats' && <RepeatPalette editor={editor} item={item} />}
        {tab === 'details' && (
          <>
            {note && (
              <EditorStepper
                label={t('panel.pitch')}
                value={text.pitch(note.midi, note.alter)}
                less={{ icon: 'down', label: t('panel.lower'), onClick: () => editor.move(-1, note.start) }}
                more={{ icon: 'up', label: t('panel.higher'), onClick: () => editor.move(1, note.start) }}
              />
            )}
            <EditorStepper
              label={t('panel.starts')}
              value={text.beat(item.start)}
              less={{
                icon: 'left',
                label: t('panel.earlier'),
                disabled: Boolean(tuplet),
                onClick: () => editor.moveInTime(-1),
              }}
              more={{
                icon: 'right',
                label: t('panel.later'),
                disabled: Boolean(tuplet),
                onClick: () => editor.moveInTime(1),
              }}
            />
            <EditorStepper
              label={t('edit.length')}
              value={text.length(item)}
              less={{
                icon: 'left',
                label: t('panel.shorter'),
                disabled: Boolean(tuplet) || !shorter,
                onClick: () => shorter && editor.setLength(shorter),
              }}
              more={{
                icon: 'right',
                label: t('panel.longer'),
                disabled: Boolean(tuplet) || !longer,
                onClick: () => longer && editor.setLength(longer),
              }}
            />
            {tupletName && (
              <p className="note-panel__hint">
                {t('panel.tupletHint', { name: tupletName, kind: note ? 'note' : 'rest' })}
              </p>
            )}
            <div className="actions">
              <Button onClick={() => onPlayFrom(item.start)}>{t('panel.playFrom')}</Button>
              {note ? (
                <Button onClick={editor.remove}>{t('edit.delete')}</Button>
              ) : (
                <Button onClick={() => editor.startAdding('note')}>{t('edit.addNote')}</Button>
              )}
              {tupletName && (
                <Button onClick={editor.removeTuplet}>{t('panel.removeTuplet', { name: tupletName })}</Button>
              )}
            </div>
          </>
        )}
        {tab === 'symbols' && (
          <>
            <SymbolPalette editor={editor} />
            {spans.map(([span, end]) => (
              <EditorStepper
                key={span}
                label={t(`panel.ends.${span}`)}
                value={text.place(end)}
                less={{
                  icon: 'left',
                  label: t('panel.endEarlier'),
                  onClick: () => void editor.moveSpanEnd(span, -1),
                }}
                more={{ icon: 'right', label: t('panel.endLater'), onClick: () => void editor.moveSpanEnd(span, 1) }}
              />
            ))}
            {spans.length === 0 && <p>{t(note ? 'panel.noteHint' : 'panel.restHint')}</p>}
          </>
        )}
      </Tabs>
    </section>
  );
}
