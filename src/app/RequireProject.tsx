import { Navigate, Outlet } from 'react-router';
import { useProjectStore } from '@/core/project/projectStore';
import { PATHS } from './paths';

/** Pages inside this need an open song. Without one, for example after a reload, start at import. */
export function RequireProject() {
  const { open } = useProjectStore();
  return open ? <Outlet context={open} /> : <Navigate to={PATHS.import} replace />;
}
