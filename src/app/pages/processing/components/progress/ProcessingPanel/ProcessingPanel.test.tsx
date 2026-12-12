import { screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { ProcessingPanel } from './ProcessingPanel';

test('shows finished, current and waiting steps, and can be cancelled', async () => {
  const onCancel = vi.fn();
  const { user } = renderInApp(
    <ProcessingPanel
      details="song.mp3"
      progress={{ step: 'separate', fraction: 0.5 }}
      seconds={200}
      log={[{ id: 'log.tools' }]}
      onCancel={onCancel}
    />,
  );
  const [steps] = screen.getAllByRole('list');
  expect(
    within(steps)
      .getAllByRole('listitem')
      .map((li) => li.className),
  ).toEqual(['step step--done', 'step step--current', 'step step--waiting', 'step step--waiting']);
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
  expect(screen.getByRole('log')).toHaveTextContent('The audio tools are ready');
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onCancel).toHaveBeenCalledOnce();
});

test('warns about the download only while it may be happening', () => {
  const panel = (step: 'tools' | 'notes') => (
    <ProcessingPanel details="song.mp3" progress={{ step, fraction: 0 }} log={[]} onCancel={() => {}} />
  );
  const { unmount } = renderInApp(panel('tools'));
  expect(screen.getByText('The first visit downloads about 260 MB')).toBeInTheDocument();
  unmount();
  renderInApp(panel('notes'));
  expect(screen.getByText('Usually takes a minute or two')).toBeInTheDocument();
});

test('says it may take a long time when slow', () => {
  renderInApp(
    <ProcessingPanel
      details="song.mp3"
      progress={{ step: 'separate', fraction: 0.5 }}
      log={[]}
      onCancel={() => {}}
      slow
    />,
  );
  expect(screen.getByText('This may take a long time')).toBeInTheDocument();
  expect(screen.queryByText('Usually takes a minute or two')).not.toBeInTheDocument();
});

test('shows the reading steps and the page being read for sheet music', () => {
  renderInApp(
    <ProcessingPanel
      details="ode.pdf · 2 pages"
      progress={{ step: 'pages', fraction: 0.5, pages: 2 }}
      log={[]}
      onCancel={() => {}}
      sheet
    />,
  );
  expect(screen.getByRole('heading', { name: 'Reading your sheet music' })).toBeInTheDocument();
  expect(screen.getByText('Usually takes under a minute')).toBeInTheDocument();
  const [steps] = screen.getAllByRole('list');
  expect(
    within(steps)
      .getAllByRole('listitem')
      .map((li) => li.textContent),
  ).toEqual([
    expect.stringContaining('Get the reading tools ready'),
    expect.stringContaining('Find the staves on each pagePage 2 of 2'),
    expect.stringContaining('Read the notes'),
    expect.stringContaining('Write the violin part and piano backing'),
  ]);
});
