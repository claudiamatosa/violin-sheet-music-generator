import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ZoomControl } from './ZoomControl';

export default { title: 'Pages/Edit/Toolbar/ZoomControl' } satisfies Meta;

function Demo() {
  const [zoom, setZoom] = useState(1);
  return <ZoomControl zoom={zoom} onChange={setZoom} />;
}

export const Default: StoryObj = { render: () => <Demo /> };
