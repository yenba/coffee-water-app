/**
 * One place to check every value that enters the app: user input, share
 * links, localStorage, the cross-tab storage event, and backup imports.
 * Each parser returns the clean value or null.
 */
import { BUFFER_SALTS, HARDNESS_SALTS, type SaltPurpose } from "../data/salts";
import { RECIPES, type Recipe } from "../data/recipes";
import type { Unit } from "./calculations";

export type Theme = "system" | "light" | "dark";

/** Highest GH or KH accepted, in ppm as CaCO3. Built-in recipes top out near 170. */
export const MAX_PPM = 1000;
/** Longest recipe name accepted. */
export const MAX_NAME_LENGTH = 100;

const BUILT_IN_NAMES = new Set(RECIPES.map((r) => r.name.toLowerCase()));

export const isBuiltInName = (name: string): boolean =>
  BUILT_IN_NAMES.has(name.trim().toLowerCase());

function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    // Number() rejects "30abc" and "30,5", unlike parseFloat.
    const n = Number(v.trim());
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** GH or KH in ppm as CaCO3: finite, 0 to MAX_PPM. */
export function parseHardness(v: unknown): number | null {
  const n = toNumber(v);
  return n !== null && n >= 0 && n <= MAX_PPM ? n : null;
}

/** Water amount: finite and above zero. */
export function parseAmount(v: unknown): number | null {
  const n = toNumber(v);
  return n !== null && n > 0 ? n : null;
}

/** Grams of salt: finite and not negative. */
export function parseGrams(v: unknown): number | null {
  const n = toNumber(v);
  return n !== null && n >= 0 ? n : null;
}

/** A recipe name: trimmed, not empty, at most MAX_NAME_LENGTH characters. */
export function parseName(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const name = v.trim();
  return name && name.length <= MAX_NAME_LENGTH ? name : null;
}

/** A percent: finite, 0 to 100. */
export function parsePercent(v: unknown): number | null {
  const n = toNumber(v);
  return n !== null && n >= 0 && n <= 100 ? n : null;
}

/**
 * A concentrate bottle: volume in mL and grams dissolved, neither negative.
 * Zero is kept (the page shows a dash) so a field being retyped is not lost.
 */
export function parseBottle(v: unknown): { volumeMl: number; grams: number } | null {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
  const b = v as Record<string, unknown>;
  const volumeMl = parseGrams(b.volumeMl);
  const grams = parseGrams(b.grams);
  return volumeMl !== null && grams !== null ? { volumeMl, grams } : null;
}

export function parseUnit(v: unknown): Unit | null {
  return v === "liters" || v === "gallons" ? v : null;
}

export function parseTheme(v: unknown): Theme | null {
  return v === "system" || v === "light" || v === "dark" ? v : null;
}

/** A salt ID that names a salt of the given purpose. */
export function parseSaltId(v: unknown, purpose: SaltPurpose): string | null {
  const list = purpose === "hardness" ? HARDNESS_SALTS : BUFFER_SALTS;
  return typeof v === "string" && list.some((s) => s.id === v) ? v : null;
}

export function parseRecipe(v: unknown): Recipe | null {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
  const r = v as Record<string, unknown>;
  const name = parseName(r.name);
  const gh = parseHardness(r.gh);
  const kh = parseHardness(r.kh);
  if (name === null || gh === null || kh === null) return null;
  return { name, gh, kh };
}

export interface RecipeListResult {
  recipes: Recipe[];
  /** Entries dropped: invalid, a built-in name, or a repeated name. */
  rejected: number;
}

/**
 * A list of custom recipes. Keeps the valid entries, drops invalid ones,
 * built-in names and repeated names (the last copy wins).
 */
export function parseRecipeList(v: unknown): RecipeListResult | null {
  if (!Array.isArray(v)) return null;
  const byName = new Map<string, Recipe>();
  let rejected = 0;
  for (const item of v) {
    const recipe = parseRecipe(item);
    if (!recipe || isBuiltInName(recipe.name)) {
      rejected++;
      continue;
    }
    const key = recipe.name.toLowerCase();
    if (byName.has(key)) {
      rejected++;
      byName.delete(key);
    }
    byName.set(key, recipe);
  }
  return { recipes: [...byName.values()], rejected };
}

/** Parse a stored JSON value, or return null. */
export function parseJSON(text: string | null): unknown {
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
