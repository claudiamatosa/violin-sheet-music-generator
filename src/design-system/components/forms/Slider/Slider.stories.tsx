import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Slider } from './Slider';

export default { title: 'General/Forms/Slider', parameters: { width: 280 } } satisfies Meta;

function Working() {
  const [value, setValue] = useState(40);
  return (
    <div style={{ display: 'flex' }}>
      <Slider label="Volume" valueText={`${value}%`} min={0} max={100} step={1} value={value} onChange={setValue} />
    </div>
  );
}

export const Default: StoryObj = { render: () => <Working /> };
