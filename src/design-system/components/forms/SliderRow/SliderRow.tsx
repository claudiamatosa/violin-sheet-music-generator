import { EditorTool } from '@/design-system/components/editor/EditorTool/EditorTool';
import { Slider } from '@/design-system/components/forms/Slider/Slider';
import './SliderRow.css';

interface SliderRowProps {
  label: string;
  /** The value in words. */
  valueText: string;
  /** Shows the name and value above the slider. Leave it out where a heading already shows them. */
  named?: boolean;
  /** The names of the minus and plus buttons. */
  less: string;
  more: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

/** A slider with buttons that change it one step at a time. */
export function SliderRow({ label, valueText, named, less, more, min, max, step, value, onChange }: SliderRowProps) {
  return (
    <div className="slider-row">
      {/* The slider has the same name and value for screen readers. */}
      {named && (
        <p className="slider-row__heading" aria-hidden="true">
          <span className="slider-row__name">{label}</span>
          <span>{valueText}</span>
        </p>
      )}
      <div className="slider-row__line">
        <EditorTool
          outlined
          icon="minus"
          label={less}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - step))}
        />
        <Slider label={label} valueText={valueText} min={min} max={max} step={step} value={value} onChange={onChange} />
        <EditorTool
          outlined
          icon="plus"
          label={more}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
        />
      </div>
    </div>
  );
}
