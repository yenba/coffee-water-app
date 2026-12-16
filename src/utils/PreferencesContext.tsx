/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Recipe } from "../data/recipes";
import type { Unit } from "./calculations";
import { clearAllStorage, safeGet, safeSet, STORAGE_KEYS } from "./storage";
import {
  isBuiltInName,
  parseAmount,
  parseJSON,
  parseRecipe,
  parseRecipeList,
  parseSaltId,
  parseTheme,
  parseUnit,
  type Theme,
} from "./validate";
import { encodeBackupCode, toBackupJSON, type BackupData, type ImportPlan } from "./backup";

export type { Unit } from "./calculations";
export type { Theme } from "./validate";

export type SaveResult = { ok: true } | { ok: false; error: string };

interface PreferencesContextType {
    unit: Unit;
    setUnit: (unit: Unit) => void;
    theme: Theme;
    setTheme: (theme: Theme) => void;
    waterAmount: number;
    setWaterAmount: (amount: number) => void;
    hardnessSaltId: string;
    setHardnessSaltId: (id: string) => void;
    bufferSaltId: string;
    setBufferSaltId: (id: string) => void;
    customRecipes: Recipe[];
    /** Save a recipe. `replaceName` is the recipe being edited, so a rename replaces it. */
    saveCustomRecipe: (recipe: Recipe, replaceName?: string) => SaveResult;
    removeCustomRecipe: (recipeName: string) => void;
    exportCode: () => string;
    exportJSON: () => string;
    applyImport: (plan: ImportPlan) => void;
    resetToDefaults: () => void;
}

const DEFAULT_UNIT: Unit = "liters";
const DEFAULT_THEME: Theme = "dark";
const DEFAULT_WATER_AMOUNT = 1.0;
const DEFAULT_HARDNESS_SALT_ID = "epsom-salt";
const DEFAULT_BUFFER_SALT_ID = "baking-soda";

const loadRecipes = (text: string | null): Recipe[] =>
    parseRecipeList(parseJSON(text))?.recipes ?? [];

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export function PreferencesProvider({ children }: { children: ReactNode }) {
    const [unit, setUnitState] = useState<Unit>(
        () => parseUnit(safeGet(STORAGE_KEYS.unit)) ?? DEFAULT_UNIT);
    const [theme, setThemeState] = useState<Theme>(
        () => parseTheme(safeGet(STORAGE_KEYS.theme)) ?? DEFAULT_THEME);
    const [waterAmount, setWaterAmountState] = useState<number>(
        () => parseAmount(safeGet(STORAGE_KEYS.waterAmount)) ?? DEFAULT_WATER_AMOUNT);
    const [hardnessSaltId, setHardnessSaltIdState] = useState<string>(
        () => parseSaltId(safeGet(STORAGE_KEYS.hardnessSalt), "hardness") ?? DEFAULT_HARDNESS_SALT_ID);
    const [bufferSaltId, setBufferSaltIdState] = useState<string>(
        () => parseSaltId(safeGet(STORAGE_KEYS.bufferSalt), "buffer") ?? DEFAULT_BUFFER_SALT_ID);
    const [customRecipes, setCustomRecipesState] = useState<Recipe[]>(
        () => loadRecipes(safeGet(STORAGE_KEYS.recipes)));

    const setUnit = useCallback((newUnit: Unit) => {
        setUnitState(newUnit);
        safeSet(STORAGE_KEYS.unit, newUnit);
    }, []);

    const setTheme = useCallback((newTheme: Theme) => {
        setThemeState(newTheme);
        safeSet(STORAGE_KEYS.theme, newTheme);
    }, []);

    /** Invalid amounts (zero, negative, not a number) are ignored, not replaced. */
    const setWaterAmount = useCallback((amount: number) => {
        const valid = parseAmount(amount);
        if (valid === null) return;
        setWaterAmountState(valid);
        safeSet(STORAGE_KEYS.waterAmount, String(valid));
    }, []);

    const setHardnessSaltId = useCallback((id: string) => {
        const valid = parseSaltId(id, "hardness");
        if (valid === null) return;
        setHardnessSaltIdState(valid);
        safeSet(STORAGE_KEYS.hardnessSalt, valid);
    }, []);

    const setBufferSaltId = useCallback((id: string) => {
        const valid = parseSaltId(id, "buffer");
        if (valid === null) return;
        setBufferSaltIdState(valid);
        safeSet(STORAGE_KEYS.bufferSalt, valid);
    }, []);

    const updateRecipes = useCallback((update: (prev: Recipe[]) => Recipe[]) => {
        setCustomRecipesState((prev) => {
            const next = update(prev);
            safeSet(STORAGE_KEYS.recipes, JSON.stringify(next));
            return next;
        });
    }, []);

    const saveCustomRecipe = useCallback((recipe: Recipe, replaceName?: string): SaveResult => {
        const valid = parseRecipe(recipe);
        if (!valid) return { ok: false, error: "GH and KH must be numbers from 0 to 1000, and the name must not be empty." };
        if (isBuiltInName(valid.name)) {
            return { ok: false, error: `"${valid.name}" is a built-in recipe. Choose another name.` };
        }
        const drop = new Set([valid.name.toLowerCase()]);
        if (replaceName) drop.add(replaceName.toLowerCase());
        updateRecipes((prev) => [...prev.filter((r) => !drop.has(r.name.toLowerCase())), valid]);
        return { ok: true };
    }, [updateRecipes]);

    const removeCustomRecipe = useCallback((recipeName: string) => {
        updateRecipes((prev) => prev.filter((r) => r.name !== recipeName));
    }, [updateRecipes]);

    const backupData = useCallback((): BackupData => ({
        unit, theme, waterAmount, hardnessSaltId, bufferSaltId, customRecipes,
    }), [unit, theme, waterAmount, hardnessSaltId, bufferSaltId, customRecipes]);

    const exportCode = useCallback(() => encodeBackupCode(backupData()), [backupData]);
    const exportJSON = useCallback(() => toBackupJSON(backupData(), true), [backupData]);

    const applyImport = useCallback((plan: ImportPlan) => {
        const v = plan.values;
        if (v.unit) setUnit(v.unit);
        if (v.theme) setTheme(v.theme);
        if (v.waterAmount !== undefined) setWaterAmount(v.waterAmount);
        if (v.hardnessSaltId) setHardnessSaltId(v.hardnessSaltId);
        if (v.bufferSaltId) setBufferSaltId(v.bufferSaltId);
        if (plan.customRecipes) {
            const recipes = plan.customRecipes;
            updateRecipes(() => recipes);
        }
    }, [setUnit, setTheme, setWaterAmount, setHardnessSaltId, setBufferSaltId, updateRecipes]);

    const resetToDefaults = useCallback(() => {
        clearAllStorage();
        setUnitState(DEFAULT_UNIT);
        setThemeState(DEFAULT_THEME);
        setWaterAmountState(DEFAULT_WATER_AMOUNT);
        setHardnessSaltIdState(DEFAULT_HARDNESS_SALT_ID);
        setBufferSaltIdState(DEFAULT_BUFFER_SALT_ID);
        setCustomRecipesState([]);
    }, []);

    // Apply the theme (index.html sets it before first paint; this keeps it current)
    useEffect(() => {
        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = theme === "dark" || (theme === "system" && media.matches);
            document.documentElement.classList.toggle("dark", dark);
        };
        apply();
        if (theme !== "system") return;
        media.addEventListener("change", apply);
        return () => media.removeEventListener("change", apply);
    }, [theme]);

    // Changes made in another tab, checked like everything else
    useEffect(() => {
        const handleStorage = (e: StorageEvent) => {
            switch (e.key) {
                case STORAGE_KEYS.unit: setUnitState(parseUnit(e.newValue) ?? DEFAULT_UNIT); break;
                case STORAGE_KEYS.theme: setThemeState(parseTheme(e.newValue) ?? DEFAULT_THEME); break;
                case STORAGE_KEYS.waterAmount: setWaterAmountState(parseAmount(e.newValue) ?? DEFAULT_WATER_AMOUNT); break;
                case STORAGE_KEYS.hardnessSalt: setHardnessSaltIdState(parseSaltId(e.newValue, "hardness") ?? DEFAULT_HARDNESS_SALT_ID); break;
                case STORAGE_KEYS.bufferSalt: setBufferSaltIdState(parseSaltId(e.newValue, "buffer") ?? DEFAULT_BUFFER_SALT_ID); break;
                case STORAGE_KEYS.recipes: setCustomRecipesState(loadRecipes(e.newValue)); break;
            }
        };
        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, []);

    const value = useMemo(() => ({
        unit, setUnit,
        theme, setTheme,
        waterAmount, setWaterAmount,
        hardnessSaltId, setHardnessSaltId,
        bufferSaltId, setBufferSaltId,
        customRecipes, saveCustomRecipe, removeCustomRecipe,
        exportCode, exportJSON, applyImport,
        resetToDefaults,
    }), [unit, setUnit, theme, setTheme, waterAmount, setWaterAmount, hardnessSaltId,
        setHardnessSaltId, bufferSaltId, setBufferSaltId, customRecipes, saveCustomRecipe,
        removeCustomRecipe, exportCode, exportJSON, applyImport, resetToDefaults]);

    return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
    const context = useContext(PreferencesContext);
    if (context === undefined) {
        throw new Error("usePreferences must be used within a PreferencesProvider");
    }
    return context;
}
