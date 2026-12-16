import { describe, expect, it } from "vitest";
import {
  MAX_PPM,
  parseAmount,
  parseHardness,
  parseRecipe,
  parseRecipeList,
  parseSaltId,
  parseTheme,
} from "./validate";

describe("parseHardness", () => {
  it("accepts numbers and numeric strings in range", () => {
    expect(parseHardness(80)).toBe(80);
    expect(parseHardness("40.5")).toBe(40.5);
    expect(parseHardness(0)).toBe(0);
    expect(parseHardness(MAX_PPM)).toBe(MAX_PPM);
  });

  it.each([NaN, Infinity, -1, MAX_PPM + 1, "abc", "30abc", "30,5", "", null, undefined, "1e999"])(
    "rejects %s",
    (v) => {
      expect(parseHardness(v)).toBeNull();
    },
  );
});

describe("parseAmount", () => {
  it("needs a finite amount above zero", () => {
    expect(parseAmount(0.25)).toBe(0.25);
    expect(parseAmount(0)).toBeNull();
    expect(parseAmount(-5)).toBeNull();
    expect(parseAmount("")).toBeNull();
  });
});

describe("parseSaltId", () => {
  it("checks the purpose", () => {
    expect(parseSaltId("epsom-salt", "hardness")).toBe("epsom-salt");
    expect(parseSaltId("baking-soda", "hardness")).toBeNull();
    expect(parseSaltId("unknown", "buffer")).toBeNull();
  });
});

describe("parseTheme", () => {
  it("rejects unknown themes", () => {
    expect(parseTheme("auto")).toBeNull();
    expect(parseTheme("system")).toBe("system");
  });
});

describe("parseRecipe", () => {
  it("rejects null numbers from JSON (NaN and Infinity are stored as null)", () => {
    expect(parseRecipe(JSON.parse('{"name":"X","gh":null,"kh":40}'))).toBeNull();
  });

  it("trims the name and rejects an empty one", () => {
    expect(parseRecipe({ name: "  Mine ", gh: 1, kh: 2 })).toEqual({ name: "Mine", gh: 1, kh: 2 });
    expect(parseRecipe({ name: "  ", gh: 1, kh: 2 })).toBeNull();
  });
});

describe("parseRecipeList", () => {
  it("is null for a non-array", () => {
    expect(parseRecipeList({})).toBeNull();
    expect(parseRecipeList("x")).toBeNull();
  });

  it("drops invalid entries, built-in names and repeats", () => {
    const result = parseRecipeList([
      { name: "A", gh: 1, kh: 2 },
      { name: "B", gh: "x", kh: 2 },
      { name: "Dr. Pavlis", gh: 0, kh: 50 },
      { name: "a", gh: 3, kh: 4 },
    ]);
    expect(result).toEqual({ recipes: [{ name: "a", gh: 3, kh: 4 }], rejected: 3 });
  });
});
