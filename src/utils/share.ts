import type { Recipe } from "../data/recipes";
import type { Salt } from "../data/salts";
import { formatAmount, formatNumber, unitShort, type HardnessPart, type Unit } from "./calculations";
import { MAX_NAME_LENGTH, parseHardness } from "./validate";

/** Link that opens the Recipe Builder with this recipe. Works from any path. */
export function buildShareUrl(recipe: Recipe, base: string = window.location.href): string {
  const params = new URLSearchParams();
  params.set("name", recipe.name);
  params.set("gh", String(recipe.gh));
  params.set("kh", String(recipe.kh));
  return `${base.split("#")[0]}#/custom?${params.toString()}`;
}

export interface LinkedRecipe {
  name: string;
  gh: number;
  kh: number;
  /** The custom recipe being edited, or null for a shared link */
  editing: string | null;
}

export type ParamsResult =
  | { kind: "none" }
  | { kind: "invalid" }
  | { kind: "recipe"; recipe: LinkedRecipe };

/** Read Recipe Builder URL parameters (?name=&gh=&kh=&edit=1). */
export function readRecipeParams(params: URLSearchParams): ParamsResult {
  if (!params.has("gh") && !params.has("kh") && !params.has("name")) return { kind: "none" };
  const gh = parseHardness(params.get("gh"));
  const kh = parseHardness(params.get("kh"));
  if (gh === null || kh === null) return { kind: "invalid" };
  const name = (params.get("name") ?? "").trim().slice(0, MAX_NAME_LENGTH);
  const editing = params.get("edit") === "1" && name ? name : null;
  return { kind: "recipe", recipe: { name, gh, kh, editing } };
}

/** Plain-text recipe for the Copy button. */
export function recipeText(
  recipe: Recipe,
  waterAmount: number,
  unit: Unit,
  hardness: HardnessPart[],
  bufferSalt: Salt,
  bGrams: number,
): string {
  const mixed = hardness.length > 1;
  const lines = hardness.map(
    (p) => `• ${formatNumber(p.grams)}g ${p.salt.commonName}${mixed ? ` (${formatAmount(p.share * 100, 1)}% of GH)` : ""}`,
  );
  return `💧 ${recipe.name}
GH: ${formatNumber(recipe.gh, 1)} ppm | KH: ${formatNumber(recipe.kh, 1)} ppm (as CaCO3)

To ${formatAmount(waterAmount)} ${unitShort(unit)} of distilled/RO water, add:
${lines.join("\n")}
• ${formatNumber(bGrams)}g ${bufferSalt.commonName}`;
}
