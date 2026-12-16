import { describe, expect, it } from "vitest";
import { buildShareUrl, readRecipeParams } from "./share";
import { filterRecipes, FILTER_MAX } from "./filter";
import { RECIPES } from "../data/recipes";

describe("share links", () => {
  it("keep the path, so they work from a sub-path", () => {
    const url = buildShareUrl({ name: "A & B", gh: 80, kh: 40 }, "https://example.github.io/coffee-water-app/#/");
    expect(url).toBe("https://example.github.io/coffee-water-app/#/custom?name=A+%26+B&gh=80&kh=40");
  });

  it("are read once, with validation", () => {
    const read = (q: string) => readRecipeParams(new URLSearchParams(q));
    expect(read("")).toEqual({ kind: "none" });
    expect(read("name=X&gh=abc&kh=40")).toEqual({ kind: "invalid" });
    expect(read("name=X&gh=8000&kh=40")).toEqual({ kind: "invalid" });
    expect(read("name=X&gh=80&kh=40")).toEqual({
      kind: "recipe",
      recipe: { name: "X", gh: 80, kh: 40, editing: null },
    });
    expect(read("name=X&gh=80&kh=40&edit=1")).toMatchObject({ recipe: { editing: "X" } });
    const long = read(`name=${"n".repeat(300)}&gh=1&kh=1`);
    expect(long.kind === "recipe" && long.recipe.name.length).toBe(100);
  });
});

describe("recipe filter", () => {
  it("shows every built-in recipe with both sliders at the maximum", () => {
    expect(filterRecipes(RECIPES, FILTER_MAX, FILTER_MAX)).toHaveLength(RECIPES.length);
  });

  it("shows recipes above the slider range when the slider is at Any", () => {
    const high = [{ name: "Concentrate", gh: 350, kh: 400 }];
    expect(filterRecipes(high, FILTER_MAX, FILTER_MAX)).toHaveLength(1);
    expect(filterRecipes(high, 290, FILTER_MAX)).toHaveLength(0);
  });
});
