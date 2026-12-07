import { Outlet } from 'react-router';
import type { Engine } from '@/processing/engine/types';
import { ProjectProvider } from '@/project/ProjectProvider';
import { PageEffects } from './PageEffects';

export function Root({ engine }: { engine: Engine }) {
  return (
    <ProjectProvider engine={engine}>
      <PageEffects />
      <Outlet />
    </ProjectProvider>
  );
}
