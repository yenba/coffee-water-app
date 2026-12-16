import { useId, useState } from "react";
import { unitShort, type Unit } from "../utils/calculations";

interface WaterAmountInputProps {
    label: string;
    value: number;
    onChange: (value: number) => void;
    unit: Unit;
    step?: number;
}

export default function WaterAmountInput({
    label,
    value,
    onChange,
    unit,
    step = 0.5,
}: WaterAmountInputProps) {
    const id = useId();
    const presets = unit === "gallons" ? [1, 2.5, 5, 10] : [1, 2, 5, 10];
    const unitLabel = unitShort(unit);

    // Keep the typed text, so an empty or invalid entry is shown as such
    // instead of being replaced by 0 or 1.
    const [raw, setRaw] = useState(String(value));
    const [lastValue, setLastValue] = useState(value);
    if (value !== lastValue) {
        setLastValue(value);
        if (Number(raw) !== value) setRaw(String(value));
    }

    const parsed = raw.trim() === "" ? NaN : Number(raw);
    const invalid = !(Number.isFinite(parsed) && parsed > 0);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setRaw(e.target.value);
        const n = e.target.value.trim() === "" ? NaN : Number(e.target.value);
        if (Number.isFinite(n) && n > 0) onChange(n);
    };

    return (
        <div className="flex flex-col gap-2">
            <label htmlFor={id} className="text-sm font-medium text-gray-600 dark:text-gray-400">
                {label}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex flex-wrap gap-2" role="group" aria-label={`${label} presets`}>
                    {presets.map((preset) => (
                        <button
                            key={preset}
                            type="button"
                            onClick={() => onChange(preset)}
                            aria-pressed={value === preset}
                            className={`rounded-lg px-3 py-2 text-sm font-medium transition-all min-w-[3rem] ${value === preset
                                ? "bg-sky-500 text-white shadow-sm ring-2 ring-sky-500 ring-offset-1 dark:ring-offset-slate-900"
                                : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 hover:border-gray-400 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white dark:hover:border-slate-500"
                                }`}
                        >
                            {preset} {unitLabel}
                        </button>
                    ))}
                </div>
                <div className="flex-1 relative min-w-[6rem]">
                    <input
                        id={id}
                        type="number"
                        value={raw}
                        onChange={handleChange}
                        onBlur={() => invalid && setRaw(String(value))}
                        min={0}
                        step={step}
                        placeholder="Custom"
                        aria-invalid={invalid}
                        aria-describedby={invalid ? `${id}-error` : undefined}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none aria-[invalid=true]:border-red-500"
                    />
                </div>
            </div>
            {invalid && (
                <p id={`${id}-error`} className="text-xs text-red-600 dark:text-red-400">
                    Enter an amount above 0. Results use the last valid amount ({value} {unitLabel}).
                </p>
            )}
        </div>
    );
}
