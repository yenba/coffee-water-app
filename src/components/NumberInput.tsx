import { useId, useState } from "react";

interface NumberInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Shown after the label, e.g. "ppm" */
  unit?: string;
}

export default function NumberInput({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 0.1,
  unit,
}: NumberInputProps) {
  const id = useId();
  // Track raw string so user can clear the field and retype freely
  const [raw, setRaw] = useState(String(value));

  // Follow outside changes (e.g. a preset), but keep text like "10." that
  // already means the current value.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if (Number(raw) !== value) setRaw(String(value));
  }

  const inRange = (n: number) => Number.isFinite(n) && n >= min && (max === undefined || n <= max);
  const parsed = raw.trim() === "" ? NaN : Number(raw);
  const invalid = !inRange(parsed);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const str = e.target.value;
    setRaw(str);
    const n = str.trim() === "" ? NaN : Number(str);
    if (inRange(n)) onChange(n);
  };

  const handleBlur = () => {
    if (!Number.isFinite(parsed)) {
      setRaw(String(value)); // reset to the last valid value
      return;
    }
    const clamped = Math.min(Math.max(parsed, min), max ?? Infinity);
    setRaw(String(clamped));
    onChange(clamped);
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-600 dark:text-gray-400">
        {label}{unit && <span className="font-normal"> ({unit})</span>}
      </label>
      <input
        id={id}
        type="number"
        value={raw}
        onChange={handleChange}
        onBlur={handleBlur}
        min={min}
        max={max}
        step={step}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 aria-[invalid=true]:border-red-500"
      />
      {invalid && (
        <p id={`${id}-error`} className="text-xs text-red-600 dark:text-red-400">
          Enter a number from {min}{max !== undefined ? ` to ${max}` : " or more"}.
        </p>
      )}
    </div>
  );
}
