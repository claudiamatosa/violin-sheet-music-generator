import { EditorTool } from '@/design-system/components/editor/EditorTool/EditorTool';
import type { IconName } from '@/design-system/components/icons/Icon/Icon';
import './EditorStepper.css';

interface Step {
  icon: IconName;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}

/** A value with a button to either side of it. */
export function EditorStepper({ label, value, less, more }: { label: string; value: string; less: Step; more: Step }) {
  return (
    <div className="editor-stepper">
      <p>
        {label}
        <strong>{value}</strong>
      </p>
      <EditorTool outlined {...less} />
      <EditorTool outlined {...more} />
    </div>
  );
}
