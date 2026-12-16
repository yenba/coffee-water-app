import { useId, useMemo } from "react";
import { HARDNESS_SALTS, BUFFER_SALTS, getHardnessSalt, getBufferSalt, type Salt } from "../data/salts";
import { RECIPES, type Recipe } from "../data/recipes";
import {
  bottleCovers,
  calcGrams,
  concentrateMl,
  formatAmount,
  formatNumber,
  hardnessParts,
  toliters,
  unitShort,
  type Bottle,
} from "../utils/calculations";
import { usePreferences } from "../utils/PreferencesContext";
import { usePersistedState } from "../utils/usePersistedState";
import { STORAGE_KEYS } from "../utils/storage";
import { parseBottle, parseName } from "../utils/validate";
import SolutionSelect from "../components/SolutionSelect";
import WaterAmountInput from "../components/WaterAmountInput";
import UnitToggle from "../components/UnitToggle";
import NumberInput from "../components/NumberInput";
import HardnessMixInput from "../components/HardnessMixInput";

/** Starting bottle: change it to match your own. */
const DEFAULT_BOTTLE: Bottle = { volumeMl: 500, grams: 10 };

interface BottleRow {
  key: string;
  role: string;
  salt: Salt;
  /** Grams the chosen water amount needs */
  grams: number;
  bottle: Bottle;
  setBottle: (b: Bottle) => void;
  color: "sky" | "violet";
}

function BottleCard({ row, waterAmount, unit }: { row: BottleRow; waterAmount: number; unit: "liters" | "gallons" }) {
  const ml = concentrateMl(row.grams, row.bottle);
  const covers = bottleCovers(row.bottle, row.grams, waterAmount);
  const text = row.color === "sky" ? "text-sky-600 dark:text-sky-400" : "text-violet-600 dark:text-violet-400";
  return (
    <section
      aria-label={`${row.role} concentrate`}
      className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400">{row.role}</p>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{row.salt.commonName}</h2>
        <p className="text-xs text-gray-500 dark:text-slate-400 font-mono">{row.salt.formula}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberInput
          label="Bottle Size"
          unit="mL"
          value={row.bottle.volumeMl}
          onChange={(volumeMl) => row.setBottle({ ...row.bottle, volumeMl })}
          step={10}
        />
        <NumberInput
          label="Salt Dissolved"
          unit="g"
          value={row.bottle.grams}
          onChange={(grams) => row.setBottle({ ...row.bottle, grams })}
          step={0.5}
        />
      </div>
      <div className="border-t border-gray-100 pt-4 dark:border-slate-800">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Add to {formatAmount(waterAmount)} {unitShort(unit)} of water:
        </p>
        <p className={`text-3xl font-black tabular-nums ${text}`}>
          <output aria-live="polite">{ml === null ? "—" : formatAmount(ml, 2)}</output>
          <span className="ml-1 text-base font-semibold">mL</span>
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Same as {formatNumber(row.grams)} g of salt.
          {covers !== null && ` One bottle makes about ${formatAmount(covers, 1)} ${unitShort(unit)} of this recipe.`}
        </p>
      </div>
    </section>
  );
}

export default function Concentrate() {
  const {
    unit, setUnit,
    waterAmount, setWaterAmount,
    hardnessSaltId, setHardnessSaltId,
    bufferSaltId, setBufferSaltId,
    secondHardnessSaltId, secondHardnessPercent,
    customRecipes,
  } = usePreferences();
  const recipeId = useId();

  const [recipeName, setRecipeName] = usePersistedState<string | null>(STORAGE_KEYS.concentrateRecipe, null, parseName);
  const [hardnessBottle, setHardnessBottle] = usePersistedState(STORAGE_KEYS.concentrateHardness, DEFAULT_BOTTLE, parseBottle);
  const [secondBottle, setSecondBottle] = usePersistedState(STORAGE_KEYS.concentrateSecondHardness, DEFAULT_BOTTLE, parseBottle);
  const [bufferBottle, setBufferBottle] = usePersistedState(STORAGE_KEYS.concentrateBuffer, DEFAULT_BOTTLE, parseBottle);

  const allRecipes = useMemo<Recipe[]>(() => [...RECIPES, ...customRecipes], [customRecipes]);
  // A deleted or renamed recipe falls back to the first one
  const recipe = allRecipes.find((r) => r.name === recipeName) ?? allRecipes[0];

  const hardnessSalt = getHardnessSalt(hardnessSaltId);
  const bufferSalt = getBufferSalt(bufferSaltId);
  const secondSalt = secondHardnessSaltId ? getHardnessSalt(secondHardnessSaltId) : null;
  const waterLiters = toliters(waterAmount, unit);

  const parts = hardnessParts(hardnessSalt, secondSalt, secondHardnessPercent, recipe.gh, waterLiters);
  const mixed = parts.length > 1;
  const rows: BottleRow[] = [
    ...parts.map((part, i): BottleRow => ({
      key: part.salt.id,
      role: mixed ? `Hardness (${formatAmount(part.share * 100, 1)}% of GH)` : "Hardness",
      salt: part.salt,
      grams: part.grams,
      bottle: i === 0 ? hardnessBottle : secondBottle,
      setBottle: i === 0 ? setHardnessBottle : setSecondBottle,
      color: "sky",
    })),
    {
      key: bufferSalt.id,
      role: "Buffer",
      salt: bufferSalt,
      grams: calcGrams(bufferSalt.calcAmount, recipe.kh, waterLiters),
      bottle: bufferBottle,
      setBottle: setBufferBottle,
      color: "violet",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Concentrates</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Small doses are hard to weigh. Dissolve a larger amount of each salt in a bottle of
          distilled water, then measure the concentrate by volume.
        </p>
      </div>

      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-1">
          <label htmlFor={recipeId} className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Recipe
          </label>
          <select
            id={recipeId}
            value={recipe.name}
            onChange={(e) => setRecipeName(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            {allRecipes.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name} (GH {formatAmount(r.gh, 1)}, KH {formatAmount(r.kh, 1)})
              </option>
            ))}
          </select>
        </div>
        <UnitToggle unit={unit} setUnit={setUnit} />
        <div className="grid gap-4 sm:grid-cols-3">
          <WaterAmountInput label="Water Amount" value={waterAmount} onChange={setWaterAmount} unit={unit} />
          <SolutionSelect label="Hardness Solution" salts={HARDNESS_SALTS} value={hardnessSalt.id} onChange={setHardnessSaltId} />
          <SolutionSelect label="Buffer Solution" salts={BUFFER_SALTS} value={bufferSalt.id} onChange={setBufferSaltId} />
        </div>
        <HardnessMixInput />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => (
          <BottleCard key={row.key} row={row} waterAmount={waterAmount} unit={unit} />
        ))}
      </div>

      <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600 dark:text-gray-400">
        <li>Use one bottle per salt. Calcium and bicarbonate in the same bottle can form a deposit.</li>
        <li>Make sure all of the salt dissolves before you use the bottle, and label it.</li>
        <li>The Bottle Size is the final volume of the concentrate, not the water you started with.</li>
      </ul>
    </div>
  );
}
