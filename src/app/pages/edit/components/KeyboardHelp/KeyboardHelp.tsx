import { useT } from '@/i18n/useT';
import './KeyboardHelp.css';

const KEYS = [
  ['← →', 'panel.keyChoose'],
  ['↑ ↓', 'panel.keyPitch'],
  ['Alt ← →', 'panel.keyTime'],
  ['Delete', 'panel.keyDelete'],
] as const;

export function KeyboardHelp() {
  const t = useT();
  return (
    <dl className="keyboard-help">
      {KEYS.map(([keys, action]) => (
        <div key={keys}>
          <dt translate="no">{keys}</dt>
          <dd>{t(action)}</dd>
        </div>
      ))}
    </dl>
  );
}
