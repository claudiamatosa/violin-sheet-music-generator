import { Navigate, useNavigate } from 'react-router';
import { AppShell } from '@/app/components/AppShell/AppShell';
import { OutputOverview } from '@/app/components/OutputOverview/OutputOverview';
import { ProcessingPanel } from '@/app/pages/processing/components/ProcessingPanel/ProcessingPanel';
import { PATHS } from '@/app/paths';
import { useProjectStore } from '@/core/project/projectStore';
import { Badge } from '@/design-system/components/Badge/Badge';
import { useT } from '@/i18n/useT';
import { formatTime } from '@/shared/format';

export function ProcessingPage() {
  const t = useT();
  const { job } = useProjectStore();
  const navigate = useNavigate();
  if (!job) return <Navigate to={PATHS.import} replace />;

  const { source, progress, seconds, log } = job;
  return (
    <AppShell
      breadcrumb={source.title}
      songCrumb
      headerAction={<Badge>{t('app.summary')}</Badge>}
      eyebrow={t('import.eyebrow')}
      title={source.title}
      songTitle
      intro={t('processing.intro')}
    >
      <div className="columns">
        <ProcessingPanel
          details={seconds ? `${source.fileName} · ${formatTime(seconds)}` : source.fileName}
          progress={progress}
          seconds={seconds}
          log={log}
          onCancel={() => void navigate(PATHS.import, { replace: true })}
        />
        <OutputOverview />
      </div>
    </AppShell>
  );
}
