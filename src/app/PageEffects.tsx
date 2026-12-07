import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useT } from '@/i18n/useT';
import { useProjectStore } from '@/core/project/projectStore';

/** Keeps the window title and scroll position right as pages change. */
export function PageEffects() {
  const t = useT();
  const { pathname } = useLocation();
  const { open, job } = useProjectStore();
  const song = open?.project.title ?? job?.source.title;
  useEffect(() => {
    document.title = song ? t('app.songTitle', { song, app: 'Counterpart' }) : 'Counterpart';
  }, [song, t]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page is the reason to scroll.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
