import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Choice } from './Choice';

export default { title: 'Design system/Forms/Choice' } satisfies Meta;

function Demo({ layout }: { layout: 'segments' | 'list' }) {
  const [value, setValue] = useState('One');
  return (
    <Choice
      label="Example"
      layout={layout}
      options={['One', 'Two', 'Three'].map((v) => ({ value: v, label: v }))}
      value={value}
      onChange={setValue}
    />
  );
}

export const Segments: StoryObj = { render: () => <Demo layout="segments" /> };
export const List: StoryObj = { render: () => <Demo layout="list" /> };
