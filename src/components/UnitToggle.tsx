import type { Unit } from "../utils/calculations";

/**
 * Switches the volume unit. The amount keeps its number: 2 L becomes 2 US gal.
 */
export default function UnitToggle({ unit, setUnit }: { unit: Unit; setUnit: (u: Unit) => void }) {
  const other: Unit = unit === "liters" ? "gallons" : "liters";
  return (
    <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
        Volume Unit: <strong className="text-sky-600 dark:text-sky-400">{unit === "liters" ? "Liters" : "US gallons"}</strong>
      </span>
      <button
        type="button"
        onClick={() => setUnit(other)}
        className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-400 cursor-pointer"
      >
        Switch to {other === "liters" ? "liters" : "US gallons"}
      </button>
    </div>
  );
}
