import type { Recipe } from "../data/recipes";

/** Slider maximum on the Recipe Picker. At this value the slider means "Any". */
export const FILTER_MAX = 300;

/** Recipes within the GH/KH limits. A limit at FILTER_MAX means no limit. */
export function filterRecipes(recipes: Recipe[], maxGH: number, maxKH: number): Recipe[] {
  return recipes.filter(
    (r) => (maxGH >= FILTER_MAX || r.gh <= maxGH) && (maxKH >= FILTER_MAX || r.kh <= maxKH),
  );
}
