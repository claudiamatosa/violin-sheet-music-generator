import { type ReactNode, useEffect } from 'react';
import { type ScoreEditor, useScoreEditor } from '@/app/pages/edit/useScoreEditor';

interface WithEditorProps {
  /** Written position to select first, in sixteenths. */
  selected?: number;
  /** Something to do once, after selecting. */
  begin?: (editor: ScoreEditor) => void;
  children: (editor: ScoreEditor) => ReactNode;
}

/** Gives part of the editor a real one to work with, inside an open song. */
export function WithEditor({ selected, begin, children }: WithEditorProps) {
  const editor = useScoreEditor();
  const { item } = editor;
  // biome-ignore lint/correctness/useExhaustiveDependencies: only the first time.
  useEffect(() => editor.select(selected), []);
  const isReady = selected === undefined || item?.start === selected;
  // biome-ignore lint/correctness/useExhaustiveDependencies: only once, when there is something to change.
  useEffect(() => {
    if (isReady) begin?.(editor);
  }, [isReady]);
  return children(editor);
}
