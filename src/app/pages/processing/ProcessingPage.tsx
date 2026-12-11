import { Navigate, useNavigate } from 'react-router';
import { AppShell } from '@/app/components/layout/AppShell/AppShell';
import { OutputOverview } from '@/app/components/layout/OutputOverview/OutputOverview';
import { ToolCredits } from '@/app/pages/processing/components/credits/ToolCredits/ToolCredits';
import { ProcessingPanel } from '@/app/pages/processing/components/progress/ProcessingPanel/ProcessingPanel';
import { PATHS } from '@/app/paths';
import { useProjectStore } from '@/core/project/projectStore';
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
          slow={source.allowSlow}
          onCancel={() => void navigate(PATHS.import, { replace: true })}
        />
        <OutputOverview>
          <ToolCredits source="audio" />
        </OutputOverview>
      </div>
    </AppShell>
  );
}
