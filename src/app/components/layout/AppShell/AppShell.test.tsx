import { screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { renderInApp } from '@/test/renderInApp';
import { AppShell } from './AppShell';

const props = {
  breadcrumb: 'Winter',
  headerAction: <button type="button">New</button>,
  eyebrow: 'Step',
  title: 'Winter Song',
  intro: 'Intro',
};

test('frames a page with its title, action and workflow', () => {
  renderInApp(<AppShell {...props}>Content</AppShell>);
  expect(screen.getByRole('main')).toHaveTextContent('Content');
  expect(screen.getByRole('heading', { level: 1, name: 'Winter Song' })).not.toHaveAttribute('translate');
  expect(screen.getByRole('button', { name: 'New' })).toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: 'Workflow' })).toBeInTheDocument();
});

afterEach(() => vi.unstubAllGlobals());

test('leads back to the songs, and says whether the open one is saved', async () => {
  const { user, path } = renderInApp(
    <AppShell {...props} withSong>
      Content
    </AppShell>,
    { saving: 'blocked' },
  );
  expect(screen.getByRole('banner')).toContainElement(screen.getByText('Not saved'));
  expect(screen.getByRole('alert')).toBeInTheDocument();
  await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Your songs' }));
  expect(path()).toBe('/songs');
});

test('moves saving below the title on phones', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  renderInApp(
    <AppShell {...props} withSong>
      Content
    </AppShell>,
  );
  expect(screen.getByRole('main')).toContainElement(screen.getByRole('button', { name: 'Save file' }));
  expect(screen.getAllByLabelText('Open saved project')).toHaveLength(1);
});

test('never translates the name of a song', () => {
  renderInApp(
    <AppShell {...props} songTitle songCrumb>
      Content
    </AppShell>,
  );
  expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('translate', 'no');
  expect(screen.getByText('Winter')).toHaveAttribute('translate', 'no');
});

test('names the window after the page', () => {
  renderInApp(<AppShell {...props}>Content</AppShell>);
  expect(document.title).toBe('Winter Song · Counterpoint');
});

test('lets the keyboard skip the menu', async () => {
  const { user } = renderInApp(<AppShell {...props}>Content</AppShell>);
  await user.tab();
  expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(screen.getByRole('main')).toHaveFocus();
});
