import { Icon, type IconName } from '@/design-system/components/icons/Icon/Icon';
import './EditorTool.css';

type Face = { icon: IconName; text?: undefined } | { icon?: undefined; text: string };

/** Shows an icon, or words that musicians write out, such as "Fine". */
type EditorToolProps = Face & {
  /** Read by screen readers and shown as a tooltip. */
  label: string;
  /** For tools that stay on. Leave it out for tools that act once. */
  selected?: boolean;
  disabled?: boolean;
  /** Draws a border, for buttons that stand apart from a toolbar. */
  outlined?: boolean;
  onClick: () => void;
};

export function EditorTool({ icon, text, label, selected, disabled, outlined, onClick }: EditorToolProps) {
  return (
    <button
      type="button"
      className={`editor-tool ${outlined ? 'editor-tool--outlined' : ''}`}
      aria-label={label}
      title={label}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      {icon ? <Icon name={icon} /> : <span translate="no">{text}</span>}
    </button>
  );
}
