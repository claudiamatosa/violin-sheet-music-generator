import { Icon } from '@/design-system/components/Icon/Icon';
import { useT } from '@/i18n/useT';
import './DownloadRow.css';

export function DownloadRow({
  label,
  format,
  primary,
  onClick,
}: {
  label: string;
  format: string;
  primary?: boolean;
  onClick: () => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      className={`download-row ${primary ? 'download-row--primary' : ''}`}
      aria-label={t('track.download', { track: label, format })}
      onClick={onClick}
    >
      {label}
      <Icon name="download" />
    </button>
  );
}
