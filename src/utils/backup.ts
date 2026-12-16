/**
 * Backup format: export to JSON or a text code, and check an import before
 * anything is applied.
 */
import type { Recipe } from "../data/recipes";
import type { Unit } from "./calculations";
import {
  parseAmount,
  parsePercent,
  parseRecipeList,
  parseSaltId,
  parseTheme,
  parseUnit,
  type Theme,
} from "./validate";

export const BACKUP_VERSION = 1;

export interface BackupData {
  unit: Unit;
  theme: Theme;
  waterAmount: number;
  hardnessSaltId: string;
  bufferSaltId: string;
  /** Added after version 1 shipped; older backups leave them out */
  secondHardnessSaltId?: string | null;
  secondHardnessPercent?: number;
  customRecipes: Recipe[];
}

export function toBackupJSON(data: BackupData, pretty = false): string {
  return JSON.stringify({ version: BACKUP_VERSION, ...data }, null, pretty ? 2 : undefined);
}

/** Text code: base64 of the UTF-8 JSON, so any recipe name survives. */
export function encodeBackupCode(data: BackupData): string {
  const bytes = new TextEncoder().encode(toBackupJSON(data));
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/** Decode a text code. Old codes were Latin-1, new ones UTF-8; both work. */
export function decodeBackupCode(code: string): string | null {
  let binary: string;
  try {
    binary = atob(code.replace(/\s+/g, ""));
  } catch {
    return null;
  }
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return binary; // pre-UTF-8 code: each byte is one Latin-1 character
  }
}

export interface ImportPlan {
  values: Partial<Omit<BackupData, "customRecipes">>;
  /** null when the backup has no recipe list */
  customRecipes: Recipe[] | null;
  applied: string[];
  rejected: string[];
}

const FIELDS = [
  "unit", "theme", "waterAmount", "hardnessSaltId", "bufferSaltId",
  "secondHardnessSaltId", "secondHardnessPercent", "customRecipes",
] as const;

/**
 * Check a parsed backup. Returns null when it is not a backup at all (not an
 * object, or no known field). Otherwise lists what will be applied and what
 * was rejected, so the UI can say so before and after.
 */
export function planImport(raw: unknown): ImportPlan | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const data = raw as Record<string, unknown>;
  if (!FIELDS.some((f) => f in data)) return null;

  const plan: ImportPlan = { values: {}, customRecipes: null, applied: [], rejected: [] };
  const take = <K extends keyof ImportPlan["values"]>(
    field: K,
    label: string,
    value: ImportPlan["values"][K] | null,
  ) => {
    if (!(field in data)) return;
    if (value === null) plan.rejected.push(label);
    else {
      plan.values[field] = value;
      plan.applied.push(label);
    }
  };
  take("unit", "unit", parseUnit(data.unit));
  take("theme", "theme", parseTheme(data.theme));
  take("waterAmount", "water amount", parseAmount(data.waterAmount));
  take("hardnessSaltId", "hardness salt", parseSaltId(data.hardnessSaltId, "hardness"));
  take("bufferSaltId", "buffer salt", parseSaltId(data.bufferSaltId, "buffer"));
  // null is a valid value here: no second salt
  if ("secondHardnessSaltId" in data) {
    const id = data.secondHardnessSaltId;
    const valid = id === null ? null : parseSaltId(id, "hardness");
    if (id !== null && valid === null) plan.rejected.push("second hardness salt");
    else {
      plan.values.secondHardnessSaltId = valid;
      plan.applied.push("second hardness salt");
    }
  }
  take("secondHardnessPercent", "second hardness share", parsePercent(data.secondHardnessPercent));

  if ("customRecipes" in data) {
    const list = parseRecipeList(data.customRecipes);
    if (!list) plan.rejected.push("recipes");
    else {
      plan.customRecipes = list.recipes;
      plan.applied.push(`${list.recipes.length} recipe${list.recipes.length === 1 ? "" : "s"}`);
      if (list.rejected) {
        plan.rejected.push(`${list.rejected} recipe${list.rejected === 1 ? "" : "s"} (invalid, duplicate or a built-in name)`);
      }
    }
  }
  return plan;
}

/** Parse import text: a JSON backup, or a text code. */
export function parseImportText(text: string): ImportPlan | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const json = trimmed.startsWith("{") ? trimmed : decodeBackupCode(trimmed);
  if (json === null) return null;
  try {
    return planImport(JSON.parse(json));
  } catch {
    return null;
  }
}
