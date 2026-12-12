import { useRef, useState } from 'react';
import { AppShell } from '@/app/components/layout/AppShell/AppShell';
import { OutputOverview } from '@/app/components/layout/OutputOverview/OutputOverview';
import { SongList } from '@/app/components/songs/SongList/SongList';
import { useSongs } from '@/app/hooks/useSongs';
import { DropZone } from '@/app/pages/import/components/upload/DropZone/DropZone';
import { PATHS } from '@/app/paths';
import { isAudioFile } from '@/core/audio/formats';
import { useProjectStore } from '@/core/project/projectStore';
import { ACCEPTED_FILES, fromFile, fromPictures, isPicturedMusic } from '@/core/project/sources';
import { Button } from '@/design-system/components/actions/Button/Button';
import { ButtonLink } from '@/design-system/components/actions/ButtonLink/ButtonLink';
import { FileButton } from '@/design-system/components/actions/FileButton/FileButton';
import { Badge } from '@/design-system/components/feedback/Badge/Badge';
import { InfoNote } from '@/design-system/components/feedback/InfoNote/InfoNote';
import { Notice } from '@/design-system/components/feedback/Notice/Notice';
import { useT } from '@/i18n/useT';
import { useRowsThatFit } from './useRowsThatFit';
import './ImportPage.css';

/** The latest songs shown even when the window has no room for them. */
const RECENT = 2;

export function ImportPage() {
  const t = useT();
  const songs = useSongs();
  const recent = useRef<HTMLElement>(null);
  const shown = useRowsThatFit(recent, songs?.length ?? 0, RECENT);
  const { process, speed, problem: latest, hardToRead, readAnyway } = useProjectStore();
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
  /** One file, or several pictures of pages, which are read together as one piece. */
  const importFiles = async (files: File[]) => {
    const pictures = files.every((file) => isPicturedMusic(file.name) && !/\.pdf$/i.test(file.name));
    if (files.length > 1 && pictures) {
      setRefused(false);
      setSlowFile(undefined);
      return void process(fromPictures(files));
    }
    await importFile(files[0]);
  };
  const importFile = async (file: File) => {
    if (isPicturedMusic(file.name)) {
      setRefused(false);
      setSlowFile(undefined);
      return void process(fromPictures([file]));
    }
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
                    <FileButton
                      appearance="secondary"
                      accept={ACCEPTED_FILES}
                      onFile={(f) => void importFile(f)}
                      onFiles={(f) => void importFiles(f)}
                    >
                      {t('import.another')}
                    </FileButton>
                  </>
                }
              >
                {t('import.slow.text')}
              </Notice>
            ) : hardToRead && !refused ? (
              <div className="hard-to-read" role="status">
                <InfoNote title={t('import.hard.title')} heading="h3">
                  {t('import.hard.text', { name: hardToRead })}
                </InfoNote>
                <div className="actions">
                  <Button appearance="primary" onClick={readAnyway}>
                    {t('import.hard.proceed')}
                  </Button>
                  <FileButton
                    appearance="secondary"
                    accept={ACCEPTED_FILES}
                    onFile={(f) => void importFile(f)}
                    onFiles={(f) => void importFiles(f)}
                  >
                    {t('import.another')}
                  </FileButton>
                </div>
              </div>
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
                      onFiles={(f) => void importFiles(f)}
                    >
                      {t('import.another')}
                    </FileButton>
                  </>
                }
              >
                {t(`failure.${problem.reason}.text`)}
              </Notice>
            ) : (
              <DropZone onFiles={(f) => void importFiles(f)} />
            )}
          </section>
          {songs && songs.length > 0 && (
            <section ref={recent} className="recent">
              <h2>{t('songs.title')}</h2>
              <SongList songs={songs.slice(0, shown)} label={t('songs.title')} />
              {shown < songs.length && (
                <ButtonLink to={PATHS.songs}>{t('songs.seeAll', { count: songs.length })}</ButtonLink>
              )}
            </section>
          )}
        </div>
        <OutputOverview source={hardToRead || problem?.sheet ? 'sheet' : 'audio'} />
      </div>
    </AppShell>
  );
}
