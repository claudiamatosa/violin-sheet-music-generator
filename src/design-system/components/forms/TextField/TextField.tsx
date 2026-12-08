import { type ComponentProps, useId } from 'react';
import './TextField.css';

type TextFieldProps = Omit<ComponentProps<'input'>, 'id' | 'className' | 'type'> & { label: string };

export function TextField({ label, ...rest }: TextFieldProps) {
  const id = useId();
  return (
    <div className="text-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} {...rest} />
    </div>
  );
}
