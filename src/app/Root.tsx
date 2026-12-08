import { Outlet } from 'react-router';
import type { Engine } from '@/core/engine/types';
import type { Library } from '@/core/project/library';
import { PageEffects } from './PageEffects';
import { ProjectProvider } from './ProjectProvider';

export function Root({ engine, library }: { engine: Engine; library: Library }) {
  return (
    <ProjectProvider engine={engine} library={library}>
      <PageEffects />
      <Outlet />
    </ProjectProvider>
  );
}
