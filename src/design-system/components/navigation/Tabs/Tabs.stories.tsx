import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Tabs } from './Tabs';

const meta = { title: 'Design system/Navigation/Tabs', component: Tabs } satisfies Meta<typeof Tabs>;
export default meta;

const TABS = [
  { value: 'details', label: 'Details' },
  { value: 'symbols', label: 'Symbols' },
];

export const Default: StoryObj = {
  render: function Example() {
    const [tab, setTab] = useState('details');
    return (
      <div style={{ width: 240 }}>
        <Tabs label="Selected note" tabs={TABS} value={tab} onChange={setTab}>
          {tab}
        </Tabs>
      </div>
    );
  },
};
