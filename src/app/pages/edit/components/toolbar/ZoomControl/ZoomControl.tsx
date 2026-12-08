import { FormattedNumber } from 'react-intl';
import { EditorTool } from '@/design-system/components/editor/EditorTool/EditorTool';
import { useT } from '@/i18n/useT';
import './ZoomControl.css';

const SMALLEST = 0.75;
const LARGEST = 1.75;
const STEP = 0.25;

export function ZoomControl({ zoom, onChange }: { zoom: number; onChange: (zoom: number) => void }) {
  const t = useT();
  return (
    <div className="zoom">
      <EditorTool
        icon="minus"
        label={t('edit.zoomOut')}
        disabled={zoom <= SMALLEST}
        onClick={() => onChange(zoom - STEP)}
      />
      <output>
        <FormattedNumber value={zoom} style="percent" />
      </output>
      <EditorTool
        icon="plus"
        label={t('edit.zoomIn')}
        disabled={zoom >= LARGEST}
        onClick={() => onChange(zoom + STEP)}
      />
    </div>
  );
}
