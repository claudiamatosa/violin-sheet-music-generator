import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { SliderRow } from './SliderRow';

export default { title: 'Design system/Forms/SliderRow', parameters: { width: 240 } } satisfies Meta;

function Working({ named }: { named?: boolean }) {
  const [value, setValue] = useState(70);
  return (
    <SliderRow
      label="Volume"
      valueText={`${value}%`}
      named={named}
      less="Quieter"
      more="Louder"
      min={0}
      max={100}
      step={5}
      value={value}
      onChange={setValue}
    />
  );
}

export const Named: StoryObj = { render: () => <Working named /> };
/** Below a heading that already shows the name and value. */
export const Unnamed: StoryObj = { render: () => <Working /> };
