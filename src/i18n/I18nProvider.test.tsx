import { render, screen } from '@testing-library/react';
import { FormattedMessage } from 'react-intl';
import { expect, test } from 'vitest';
import { I18nProvider } from './I18nProvider';

test('gives the page its words and tells the browser their language', () => {
  render(
    <I18nProvider locale="pt" messages={{ hello: 'Olá' }}>
      <FormattedMessage id="hello" />
    </I18nProvider>,
  );
  expect(screen.getByText('Olá')).toBeInTheDocument();
  expect(document.documentElement).toHaveAttribute('lang', 'pt');
});
