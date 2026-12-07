import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Button } from './Button';

test('does what it says when pressed, without submitting a form', async () => {
  const onClick = vi.fn();
  render(
    <Button icon="download" onClick={onClick}>
      Save
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Save' });
  expect(button).toHaveAttribute('type', 'button');
  await userEvent.click(button);
  expect(onClick).toHaveBeenCalledOnce();
});

test('does nothing while disabled', async () => {
  const onClick = vi.fn();
  render(
    <Button disabled onClick={onClick}>
      Save
    </Button>,
  );
  await userEvent.click(screen.getByRole('button'));
  expect(onClick).not.toHaveBeenCalled();
});

test('is secondary unless told otherwise', () => {
  render(
    <>
      <Button>One</Button>
      <Button appearance="primary" size="large">
        Two
      </Button>
    </>,
  );
  expect(screen.getByText('One')).toHaveClass('button--secondary', 'button--default');
  expect(screen.getByText('Two')).toHaveClass('button--primary', 'button--large');
});
