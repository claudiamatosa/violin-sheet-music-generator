import { type ReactNode, useId } from 'react';
import { Icon } from '@/design-system/components/icons/Icon/Icon';
import './OutputPanel.css';

interface OutputPanelProps {
  icon: 'note' | 'wave';
  eyebrow: string;
  title: string;
  badge?: ReactNode;
  children: ReactNode;
}

export function OutputPanel({ icon, eyebrow, title, badge, children }: OutputPanelProps) {
  const id = useId();
  return (
    <section className="panel output" aria-labelledby={id}>
      <header className="output__header">
        <span className={`tile ${icon === 'wave' ? 'tile--green' : ''}`}>
          <Icon name={icon} />
        </span>
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={id}>{title}</h2>
        </div>
        {badge}
      </header>
      {children}
    </section>
  );
}
