import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test } from 'vitest';
import { Tabs } from './Tabs';

const TABS = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
];
function Example() {
  const [tab, setTab] = useState('one');
  return (
    <Tabs label="Numbers" tabs={TABS} value={tab} onChange={setTab}>
      Showing {tab}
    </Tabs>
  );
}

test('shows the chosen tab', async () => {
  render(<Example />);
  expect(screen.getByRole('tabpanel', { name: 'One' })).toHaveTextContent('Showing one');
  await userEvent.click(screen.getByRole('tab', { name: 'Two' }));
  expect(screen.getByRole('tabpanel', { name: 'Two' })).toHaveTextContent('Showing two');
});

test('moves between tabs with the arrow keys, going round at the ends', async () => {
  render(<Example />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowLeft}');
  expect(screen.getByRole('tab', { name: 'Two', selected: true })).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}x');
  expect(screen.getByRole('tab', { name: 'One', selected: true })).toHaveFocus();
});
