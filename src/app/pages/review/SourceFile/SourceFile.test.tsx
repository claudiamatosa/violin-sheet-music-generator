import { expect, test } from 'vitest';
import { sampleOpen } from '@/test/projects';
import { renderInApp } from '@/test/renderInApp';
import { SourceFile } from './SourceFile';

test('shows the file and its length', () => {
  const { container } = renderInApp(<SourceFile />, { open: sampleOpen() });
  expect(container).toHaveTextContent('Winter Song.mp3Source file · 0:16');
});
