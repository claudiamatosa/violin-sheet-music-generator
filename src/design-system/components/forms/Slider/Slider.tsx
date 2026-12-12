import './Slider.css';

interface SliderProps {
  label: string;
  /** The value in words, for screen readers. */
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

/** A value to drag along a line, with the part before it filled in. The arrow keys change it by one step. */
export function Slider({ label, valueText, min, max, step, value, onChange }: SliderProps) {
  return (
    <input
      type="range"
      className="slider"
      aria-label={label}
      aria-valuetext={valueText}
      min={min}
      max={max}
      step={step}
      value={value}
      style={{ '--filled': `${(100 * (value - min)) / (max - min || 1)}%` } as React.CSSProperties}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}
