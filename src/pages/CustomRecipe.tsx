import { useEffect, useId, useMemo, useRef, useState } from "react";
import { HARDNESS_SALTS, BUFFER_SALTS, getHardnessSalt, getBufferSalt } from "../data/salts";
import { calcGrams, hardnessParts, toliters, formatNumber, formatAmount } from "../utils/calculations";
import { usePreferences } from "../utils/PreferencesContext";
import { usePersistedState } from "../utils/usePersistedState";
import { STORAGE_KEYS } from "../utils/storage";
import { MAX_NAME_LENGTH, MAX_PPM, parseHardness } from "../utils/validate";
import { readRecipeParams, type LinkedRecipe } from "../utils/share";
import { useSearchParams } from "react-router-dom";
import SolutionSelect from "../components/SolutionSelect";
import NumberInput from "../components/NumberInput";
import WaterAmountInput from "../components/WaterAmountInput";
import UnitToggle from "../components/UnitToggle";
import ResultCard from "../components/ResultCard";
import HardnessMixInput from "../components/HardnessMixInput";

type Notice = { kind: "info" | "warning"; text: string } | null;

function noticeFor(linked: LinkedRecipe | null, invalidLink: boolean): Notice {
  if (invalidLink) {
    return { kind: "warning", text: `This link had GH or KH values that are not numbers from 0 to ${MAX_PPM}. They were ignored.` };
  }
  if (!linked) return null;
  if (linked.editing) return { kind: "info", text: `Editing "${linked.editing}". Saving replaces it.` };
  return { kind: "info", text: "Loaded from a shared link. Check the values before you mix." };
}

export default function CustomRecipe() {
  const {
    unit, setUnit,
    waterAmount, setWaterAmount,
    hardnessSaltId, setHardnessSaltId,
    bufferSaltId, setBufferSaltId,
    secondHardnessSaltId, secondHardnessPercent,
    saveCustomRecipe,
  } = usePreferences();
  const [searchParams, setSearchParams] = useSearchParams();
  const nameId = useId();

  // The builder's own values, kept between visits
  const [persistedGH, setPersistedGH] = usePersistedState(STORAGE_KEYS.customGH, 30.0, parseHardness);
  const [persistedKH, setPersistedKH] = usePersistedState(STORAGE_KEYS.customKH, 70.0, parseHardness);

  // A share link or an Edit click loads its values once. They live in this
  // page's state (editable, not saved over the builder's own values) and the
  // URL parameters are then removed.
  const [linked, setLinked] = useState<LinkedRecipe | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [recipeName, setRecipeName] = useState("");
  const paramsKey = searchParams.toString();
  const [seenParams, setSeenParams] = useState("");
  if (paramsKey !== seenParams) {
    setSeenParams(paramsKey);
    const result = readRecipeParams(searchParams);
    if (result.kind !== "none") {
      const recipe = result.kind === "recipe" ? result.recipe : null;
      setLinked(recipe);
      setRecipeName(recipe?.name ?? "");
      setNotice(noticeFor(recipe, result.kind === "invalid"));
    }
  }
  useEffect(() => {
    if (readRecipeParams(searchParams).kind !== "none") setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const desiredGH = linked ? linked.gh : persistedGH;
  const desiredKH = linked ? linked.kh : persistedKH;
  const setDesiredGH = (v: number) => (linked ? setLinked({ ...linked, gh: v }) : setPersistedGH(v));
  const setDesiredKH = (v: number) => (linked ? setLinked({ ...linked, kh: v }) : setPersistedKH(v));

  const [saveStatus, setSaveStatus] = useState<"idle" | "success">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleSaveRecipe = () => {
    if (!recipeName.trim()) return;
    const result = saveCustomRecipe(
      { name: recipeName.trim(), gh: desiredGH, kh: desiredKH },
      linked?.editing ?? undefined,
    );
    if (!result.ok) {
      setSaveError(result.error);
      return;
    }
    setSaveError(null);
    setRecipeName("");
    setNotice(null);
    if (linked) setLinked({ ...linked, editing: null });
    setSaveStatus("success");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaveStatus("idle"), 2000);
  };

  const hardnessSalt = getHardnessSalt(hardnessSaltId);
  const bufferSalt = getBufferSalt(bufferSaltId);
  const secondHardnessSalt = secondHardnessSaltId ? getHardnessSalt(secondHardnessSaltId) : null;

  const results = useMemo(() => {
    const waterLiters = toliters(waterAmount, unit);
    return {
      hardness: hardnessParts(hardnessSalt, secondHardnessSalt, secondHardnessPercent, desiredGH, waterLiters),
      bufferGrams: calcGrams(bufferSalt.calcAmount, desiredKH, waterLiters),
    };
  }, [unit, waterAmount, hardnessSalt, secondHardnessSalt, secondHardnessPercent, bufferSalt, desiredGH, desiredKH]);
  const mixed = results.hardness.length > 1;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold">Coffee Water Recipe Builder</h1>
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

      {notice && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${notice.kind === "warning"
            ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200"
            : "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-200"}`}
        >
          {notice.text}
        </div>
      )}

      {/* Recipe Name — prominent at top */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 dark:border-sky-800/60 dark:bg-sky-950/30">
        <label htmlFor={nameId} className="block text-sm font-semibold text-sky-700 dark:text-sky-400 mb-2">
          Recipe Name
        </label>
        <div className="flex gap-3">
          <input
            id={nameId}
            type="text"
            value={recipeName}
            maxLength={MAX_NAME_LENGTH}
            onChange={(e) => { setRecipeName(e.target.value); setSaveError(null); }}
            onKeyDown={(e) => e.key === "Enter" && handleSaveRecipe()}
            placeholder="e.g., My Espresso Blend, TWW Inspired..."
            className="flex-1 rounded-lg border border-sky-200 bg-white px-4 py-2.5 text-sm font-medium shadow-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-sky-800/60 dark:bg-slate-800 dark:placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={handleSaveRecipe}
            disabled={!recipeName.trim()}
            className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-40 transition-all active:scale-95"
          >
            {linked?.editing ? "Save Changes" : "Save Recipe"}
          </button>
        </div>
        <p aria-live="polite" className="mt-2 text-sm min-h-[1.25rem]">
          {saveError
            ? <span className="text-red-600 dark:text-red-400">{saveError}</span>
            : saveStatus === "success" && <span className="text-green-700 dark:text-green-400">✓ Saved!</span>}
        </p>
      </div>

      {/* Two-column layout: controls on left, live results on right */}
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
              label="Desired GH (General Hardness)"
              unit="ppm as CaCO3"
              value={desiredGH}
              onChange={setDesiredGH}
              max={MAX_PPM}
              step={1}
            />
            <NumberInput
              label="Desired KH (Buffer)"
              unit="ppm as CaCO3"
              value={desiredKH}
              onChange={setDesiredKH}
              max={MAX_PPM}
              step={1}
            />
          </div>
        </div>

        {/* Right: Live Results panel */}
        <div className="flex flex-col gap-4 min-w-[220px] lg:min-w-[260px]">
          {results.hardness.map((part) => (
            <ResultCard
              key={part.salt.id}
              title={mixed ? `Hardness (${formatAmount(part.share * 100, 1)}%)` : "Hardness"}
              heading={mixed
                ? `GH ${formatAmount(desiredGH * part.share, 1)} of ${formatAmount(desiredGH, 1)} ppm`
                : `GH ${formatAmount(desiredGH, 1)} ppm`}
              value={formatNumber(part.grams)}
              valueUnit="grams"
              salts={[part.salt]}
              color="sky"
            />
          ))}
          <ResultCard
            title="Buffer"
            heading={`KH ${formatAmount(desiredKH, 1)} ppm`}
            value={formatNumber(results.bufferGrams)}
            valueUnit="grams"
            salts={[bufferSalt]}
            color="violet"
          />
        </div>
      </div>
    </div>
  );
}
