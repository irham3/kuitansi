import { useId } from "react";

interface Props<T extends string> {
  legend: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly (readonly [value: T, label: string])[];
}

/** Two or three answers side by side. Ordinary radio buttons underneath. */
export function Choice<T extends string>({ legend, value, onChange, options }: Props<T>) {
  const name = useId();
  return (
    <fieldset className="seg">
      <legend>{legend}</legend>
      {options.map(([id, label]) => (
        <label key={id}>
          <input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
