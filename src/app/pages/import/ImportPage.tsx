import { AppShell } from '@/app/components/AppShell/AppShell';
import { OutputOverview } from '@/app/components/OutputOverview/OutputOverview';
import { DropZone } from '@/app/pages/import/components/DropZone/DropZone';
import { SongFinder } from '@/app/pages/import/components/SongFinder/SongFinder';
import { ACCEPTED_AUDIO } from '@/core/audio/formats';
import { useProjectStore } from '@/core/project/projectStore';
import { fromFile, fromSong } from '@/core/project/sources';
import { Badge } from '@/design-system/components/Badge/Badge';
import { Button } from '@/design-system/components/Button/Button';
import { FileButton } from '@/design-system/components/FileButton/FileButton';
import { Icon } from '@/design-system/components/Icon/Icon';
import { Notice } from '@/design-system/components/Notice/Notice';
import { useT } from '@/i18n/useT';
import './ImportPage.css';

export function ImportPage() {
  const t = useT();
  const { open, problem, process, openFile } = useProjectStore();
  const retry = problem?.retry;
  const importFile = (file: File) => void process(fromFile(file));

  return (
    <AppShell
      hasScore={Boolean(open)}
      breadcrumb={t('import.crumb')}
      headerAction={<Badge>{t('app.summary')}</Badge>}
      eyebrow={t('import.eyebrow')}
      title={t('import.title')}
      intro={t('import.intro')}
    >
      <div className="columns">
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
                  <FileButton appearance={retry ? 'secondary' : 'primary'} accept={ACCEPTED_AUDIO} onFile={importFile}>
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
          <SongFinder onImport={(song) => void process(fromSong(song))} />
          <p className="next-step">
            <span className="tile">
              <Icon name="arrow" />
            </span>
            {t('import.next')}
          </p>
        </section>
        <OutputOverview>
          <section className="panel saved-practice">
            <h3>{t('saved.title')}</h3>
            <p>{t('saved.hint')}</p>
            <FileButton accept=".counterpart" onFile={(file) => void openFile(file)}>
              {t('saved.open')}
            </FileButton>
          </section>
        </OutputOverview>
      </div>
    </AppShell>
  );
}
