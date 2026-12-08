import { AppShell } from '@/app/components/layout/AppShell/AppShell';
import { OutputOverview } from '@/app/components/layout/OutputOverview/OutputOverview';
import { SongList } from '@/app/components/songs/SongList/SongList';
import { useSongs } from '@/app/hooks/useSongs';
import { DropZone } from '@/app/pages/import/components/upload/DropZone/DropZone';
import { PATHS } from '@/app/paths';
import { ACCEPTED_AUDIO } from '@/core/audio/formats';
import { useProjectStore } from '@/core/project/projectStore';
import { fromFile } from '@/core/project/sources';
import { Button } from '@/design-system/components/actions/Button/Button';
import { ButtonLink } from '@/design-system/components/actions/ButtonLink/ButtonLink';
import { FileButton } from '@/design-system/components/actions/FileButton/FileButton';
import { Badge } from '@/design-system/components/feedback/Badge/Badge';
import { Notice } from '@/design-system/components/feedback/Notice/Notice';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import { useT } from '@/i18n/useT';
import './ImportPage.css';

const RECENT = 2;

export function ImportPage() {
  const t = useT();
  const songs = useSongs();
  const { process, problem: latest } = useProjectStore();
  // A missing song is explained on the songs page.
  const problem = latest?.reason === 'song-not-found' ? undefined : latest;
  const retry = problem?.retry;
  const importFile = (file: File) => void process(fromFile(file));

  return (
    <AppShell
      breadcrumb={t('import.crumb')}
      eyebrow={t('import.eyebrow')}
      title={t('import.title')}
      intro={t('import.intro')}
    >
      <div className="columns">
        <div className="import">
          <section className="panel source" aria-labelledby="source-title">
            <header>
              <h2 id="source-title">{t('import.source')}</h2>
              <Badge>{t('import.formats')}</Badge>
            </header>
            {problem ? (
              <Notice
                title={t(`failure.${problem.reason}.title`)}
                actions={
                  <>
                    {retry && (
                      <Button appearance="primary" onClick={() => void process(retry)}>
                        {t('action.tryAgain')}
                      </Button>
                    )}
                    <FileButton
                      appearance={retry ? 'secondary' : 'primary'}
                      accept={ACCEPTED_AUDIO}
                      onFile={importFile}
                    >
                      {t('import.another')}
                    </FileButton>
                  </>
                }
              >
                {t(`failure.${problem.reason}.text`)}
              </Notice>
            ) : (
              <DropZone onFile={importFile} />
            )}
            <p className="next-step">
              <span className="tile">
                <Icon name="arrow" />
              </span>
              {t('import.next')}
            </p>
          </section>
          {songs && songs.length > 0 && (
            <section className="recent">
              <header>
                <h2>{t('songs.title')}</h2>
                <ButtonLink to={PATHS.songs}>{t('songs.seeAll', { count: songs.length })}</ButtonLink>
              </header>
              <SongList songs={songs.slice(0, RECENT)} label={t('songs.title')} />
            </section>
          )}
        </div>
        <OutputOverview />
      </div>
    </AppShell>
  );
}
