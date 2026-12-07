import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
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

test('never translates the name of a song', () => {
  renderInApp(
    <AppShell {...props} songTitle songCrumb>
      Content
    </AppShell>,
  );
  expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('translate', 'no');
  expect(screen.getByText('Winter')).toHaveAttribute('translate', 'no');
});
