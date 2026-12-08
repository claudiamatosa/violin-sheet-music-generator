import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { DownloadRow } from './DownloadRow';

test('says what it downloads and in which format', async () => {
  const onClick = vi.fn();
  const { user } = renderInApp(
    <DownloadRow label="Metronome only" name="Metronome only WAV" primary onClick={onClick} />,
  );
  await user.click(screen.getByRole('button', { name: 'Metronome only WAV' }));
  expect(onClick).toHaveBeenCalledOnce();
});
