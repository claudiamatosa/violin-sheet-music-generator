import { Outlet } from 'react-router';
import type { Engine } from '@/core/engine/types';
import type { Library } from '@/core/project/library';
import type { SheetReader } from '@/core/sheet/types';
import { PageEffects } from './PageEffects';
import { ProjectProvider } from './ProjectProvider';

export function Root({ engine, reader, library }: { engine: Engine; reader: SheetReader; library: Library }) {
  return (
    <ProjectProvider engine={engine} reader={reader} library={library}>
      <PageEffects />
      <Outlet />
    </ProjectProvider>
  );
}
