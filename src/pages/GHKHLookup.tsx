import { useMemo } from "react";
import { HARDNESS_SALTS, BUFFER_SALTS, getHardnessSalt, getBufferSalt } from "../data/salts";
import { calcGHKH, toliters, formatNumber } from "../utils/calculations";
import { usePreferences } from "../utils/PreferencesContext";
import { usePersistedState } from "../utils/usePersistedState";
import { STORAGE_KEYS } from "../utils/storage";
import { parseGrams } from "../utils/validate";
import SolutionSelect from "../components/SolutionSelect";
import NumberInput from "../components/NumberInput";
import WaterAmountInput from "../components/WaterAmountInput";
import UnitToggle from "../components/UnitToggle";
import ResultCard from "../components/ResultCard";
import HardnessMixInput from "../components/HardnessMixInput";

// Barista Hustle Water #4 (GH 80 / KH 40 ppm) in 1 L with Epsom salt and baking soda
const DEFAULT_HARDNESS_GRAMS = 0.197;
const DEFAULT_BUFFER_GRAMS = 0.067;

export default function GHKHLookup() {
  const {
    unit, setUnit,
    waterAmount, setWaterAmount,
    hardnessSaltId, setHardnessSaltId,
    bufferSaltId, setBufferSaltId,
    secondHardnessSaltId,
  } = usePreferences();
  const [hardnessGrams, setHardnessGrams] = usePersistedState(STORAGE_KEYS.lookupHardnessGrams, DEFAULT_HARDNESS_GRAMS, parseGrams);
  const [bufferGrams, setBufferGrams] = usePersistedState(STORAGE_KEYS.lookupBufferGrams, DEFAULT_BUFFER_GRAMS, parseGrams);
  const [secondGrams, setSecondGrams] = usePersistedState(STORAGE_KEYS.lookupSecondHardnessGrams, 0, parseGrams);

  const hardnessSalt = getHardnessSalt(hardnessSaltId);
  const bufferSalt = getBufferSalt(bufferSaltId);
  const secondSalt = secondHardnessSaltId ? getHardnessSalt(secondHardnessSaltId) : null;

  const results = useMemo(() => {
    const waterLiters = toliters(waterAmount, unit);
    const mainGH = calcGHKH(hardnessGrams, hardnessSalt.calcAmount, waterLiters);
    const secondGH = secondSalt ? calcGHKH(secondGrams, secondSalt.calcAmount, waterLiters) : 0;
    return {
      // Each salt adds its own hardness
      gh: mainGH === null || secondGH === null ? null : mainGH + secondGH,
      kh: calcGHKH(bufferGrams, bufferSalt.calcAmount, waterLiters),
    };
  }, [unit, waterAmount, hardnessSalt, secondSalt, bufferSalt, hardnessGrams, secondGrams, bufferGrams]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold">GH / KH Lookup</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          <a
            href="https://espressoaf.com/guides/water.html"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-sky-500 hover:underline transition-colors"
          >
            Take zero or low TDS water, add minerals, shake!
          </a>
        </p>
      </div>

      {/* Two-column layout on wider screens */}
      <div className="grid gap-6 lg:grid-cols-[1fr_auto]">

        {/* Left: Controls */}
        <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <UnitToggle unit={unit} setUnit={setUnit} />

          <WaterAmountInput
            label="Water Amount"
            value={waterAmount}
            onChange={setWaterAmount}
            unit={unit}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <SolutionSelect
              label="Hardness Solution"
              salts={HARDNESS_SALTS}
              value={hardnessSalt.id}
              onChange={setHardnessSaltId}
            />
            <SolutionSelect
              label="Buffer Solution"
              salts={BUFFER_SALTS}
              value={bufferSalt.id}
              onChange={setBufferSaltId}
            />
          </div>
          <HardnessMixInput />

          <div className="grid gap-4 sm:grid-cols-2">
            <NumberInput
              label={`${hardnessSalt.commonName} used`}
              unit="g"
              value={hardnessGrams}
              onChange={setHardnessGrams}
              step={0.001}
            />
            <NumberInput
              label={`${bufferSalt.commonName} used`}
              unit="g"
              value={bufferGrams}
              onChange={setBufferGrams}
              step={0.001}
            />
            {secondSalt && (
              <NumberInput
                label={`${secondSalt.commonName} used`}
                unit="g"
                value={secondGrams}
                onChange={setSecondGrams}
                step={0.001}
              />
            )}
          </div>
        </div>

        {/* Right: Results */}
        <div className="flex flex-col gap-4 min-w-[220px] lg:min-w-[260px]">
          <ResultCard
            title="General Hardness"
            heading="GH"
            value={results.gh === null ? null : formatNumber(results.gh, 1)}
            valueUnit="ppm as CaCO3"
            salts={secondSalt ? [hardnessSalt, secondSalt] : [hardnessSalt]}
            color="sky"
          />
          <ResultCard
            title="Alkalinity (Buffer)"
            heading="KH"
            value={results.kh === null ? null : formatNumber(results.kh, 1)}
            valueUnit="ppm as CaCO3"
            salts={[bufferSalt]}
            color="violet"
          />
        </div>
      </div>
    </div>
  );
}
