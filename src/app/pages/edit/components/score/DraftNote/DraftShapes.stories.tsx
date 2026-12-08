import type { Meta, StoryObj } from '@storybook/react-vite';
import { DraftRest } from '@/app/pages/edit/components/score/DraftRest/DraftRest';
import { DraftNote } from './DraftNote';

const LENGTHS = [16, 12, 8, 6, 4, 3, 2, 1];

export default { title: 'Pages/Edit/Score/Score draft' } satisfies Meta;

export const EveryLength: StoryObj = {
  render: () => (
    <svg viewBox="-3 -5 46 20" width={560} fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
      {LENGTHS.map((length, i) => (
        <g key={length} transform={`translate(${i * 5.5} 0)`}>
          <DraftNote length={length} height={-1} />
          <g transform="translate(0 4)">
            <DraftNote length={length} height={1} alter={([-1, 0, 1] as const)[i % 3]} />
          </g>
          <g transform="translate(0 11.5)">
            <DraftRest length={length} />
          </g>
        </g>
      ))}
    </svg>
  ),
};
