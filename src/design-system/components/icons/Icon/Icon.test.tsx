import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Icon, type IconName } from './Icon';

const names = Object.keys(import.meta.glob('./svg/*.svg')).map((path) => path.slice(6, -4) as IconName);

test.each(names)('%s takes the colour of its text and is hidden from screen readers', (name) => {
  const { container } = render(<Icon name={name} />);
  expect(container.querySelector('svg')).toBeInTheDocument();
  expect(container.innerHTML).toContain('currentColor');
  expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
});
