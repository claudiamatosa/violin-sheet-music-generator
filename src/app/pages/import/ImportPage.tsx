import { useState } from 'react';
import { AppShell } from '@/app/components/layout/AppShell/AppShell';
import { OutputOverview } from '@/app/components/layout/OutputOverview/OutputOverview';
import { SongList } from '@/app/components/songs/SongList/SongList';
import { useSongs } from '@/app/hooks/useSongs';
import { DropZone } from '@/app/pages/import/components/upload/DropZone/DropZone';
import { PATHS } from '@/app/paths';
import { isAudioFile } from '@/core/audio/formats';
import { useProjectStore } from '@/core/project/projectStore';
import { ACCEPTED_FILES, fromFile } from '@/core/project/sources';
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
  const { process, speed, problem: latest } = useProjectStore();
  // A recording chosen in a browser without WebGPU, waiting for the person to decide.
  const [slowFile, setSlowFile] = useState<File>();
  // A recording chosen in a browser that can't make scores at all.
  const [refused, setRefused] = useState(false);
  // A missing song is explained on the songs page.
  const problem = refused
    ? { reason: 'unsupported' as const, retry: undefined }
    : latest?.reason === 'song-not-found'
      ? undefined
      : latest;
  const retry = problem?.retry;
  const importFile = async (file: File) => {
    const pace = isAudioFile(file.name) ? await speed() : 'fast';
    setRefused(pace === 'none');
    setSlowFile(pace === 'slow' ? file : undefined);
    if (pace !== 'fast') return;
    void process(fromFile(file));
  };
  const makeSlowly = (file: File) => {
    setSlowFile(undefined);
    void process({ ...fromFile(file), allowSlow: true });
  };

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
            {slowFile ? (
              <Notice
                title={t('import.slow.title')}
                actions={
                  <>
                    <Button appearance="primary" onClick={() => makeSlowly(slowFile)}>
                      {t('import.slow.proceed')}
                    </Button>
                    <FileButton appearance="secondary" accept={ACCEPTED_FILES} onFile={(f) => void importFile(f)}>
                      {t('import.another')}
                    </FileButton>
                  </>
                }
              >
                {t('import.slow.text')}
              </Notice>
            ) : problem ? (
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
                      accept={ACCEPTED_FILES}
                      onFile={(f) => void importFile(f)}
                    >
                      {t('import.another')}
                    </FileButton>
                  </>
                }
              >
                {t(`failure.${problem.reason}.text`)}
              </Notice>
            ) : (
              <DropZone onFile={(f) => void importFile(f)} />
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
