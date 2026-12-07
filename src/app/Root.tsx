import { Outlet } from 'react-router';
import type { Engine } from '@/core/engine/types';
import { PageEffects } from './PageEffects';
import { ProjectProvider } from './ProjectProvider';

export function Root({ engine }: { engine: Engine }) {
  return (
    <ProjectProvider engine={engine}>
      <PageEffects />
      <Outlet />
    </ProjectProvider>
  );
}
