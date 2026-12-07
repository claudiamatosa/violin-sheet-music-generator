import { useId } from 'react';
import './Choice.css';

interface ChoiceProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Segments sit side by side; list stacks radio buttons. */
  layout?: 'segments' | 'list' | 'chips';
}

export function Choice<T extends string>({ label, options, value, onChange, layout = 'segments' }: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset className={`choice choice--${layout}`}>
      <legend className="visually-hidden">{label}</legend>
      {options.map((option) => (
        <label key={option.value} className="choice__option">
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
