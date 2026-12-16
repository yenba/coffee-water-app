import { useId } from "react";
import { HARDNESS_SALTS } from "../data/salts";
import { usePreferences } from "../utils/PreferencesContext";
import NumberInput from "./NumberInput";

/**
 * Optional second hardness salt and the percent of GH it supplies, for
 * recipes that mix magnesium and calcium. Shared by every page.
 */
export default function HardnessMixInput() {
  const {
    hardnessSaltId,
    secondHardnessSaltId, setSecondHardnessSaltId,
    secondHardnessPercent, setSecondHardnessPercent,
  } = usePreferences();
  const id = useId();
  const others = HARDNESS_SALTS.filter((s) => s.id !== hardnessSaltId);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium text-gray-600 dark:text-gray-400">
          Second Hardness Salt
        </label>
        <select
          id={id}
          value={secondHardnessSaltId ?? ""}
          onChange={(e) => setSecondHardnessSaltId(e.target.value || null)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">None (one hardness salt)</option>
          {others.map((salt) => (
            <option key={salt.id} value={salt.id}>
              {salt.commonName} ({salt.formula})
            </option>
          ))}
        </select>
      </div>
      {secondHardnessSaltId && (
        <NumberInput
          label="GH From Second Salt"
          unit="%"
          value={secondHardnessPercent}
          onChange={setSecondHardnessPercent}
          max={100}
          step={5}
        />
      )}
    </div>
  );
}
