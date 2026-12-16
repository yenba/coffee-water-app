import { describe, expect, it } from "vitest";
import { getBufferSalt, getHardnessSalt } from "../data/salts";
import { bottleCovers, concentrateMl, hardnessParts } from "./calculations";
import { parseBottle, parsePercent } from "./validate";
import { parseImportText, toBackupJSON } from "./backup";
import { recipeText } from "./share";

const epsom = getHardnessSalt("epsom-salt");
const cacl2 = getHardnessSalt("calcium-chloride");

describe("hardnessParts", () => {
  it("uses the main salt for all of GH when there is no second salt", () => {
    const parts = hardnessParts(epsom, null, 30, 80, 1);
    expect(parts).toHaveLength(1);
    expect(parts[0].share).toBe(1);
    expect(parts[0].grams).toBeCloseTo(0.197016, 6);
  });

  it("splits GH by percent, and the parts add up to the recipe", () => {
    const [main, second] = hardnessParts(epsom, cacl2, 30, 80, 1);
    expect(main.salt.id).toBe("epsom-salt");
    expect(main.share).toBeCloseTo(0.7);
    expect(main.grams).toBeCloseTo((2.4627 * 56) / 1000, 9);
    expect(second.salt.id).toBe("calcium-chloride");
    expect(second.grams).toBeCloseTo((1.1088 * 24) / 1000, 9);
    // Each salt's grams give back its own GH, which add to 80
    const gh = (main.grams * 1000) / main.salt.calcAmount + (second.grams * 1000) / second.salt.calcAmount;
    expect(gh).toBeCloseTo(80, 9);
  });

  it("ignores the same salt twice", () => {
    expect(hardnessParts(epsom, epsom, 50, 80, 1)).toHaveLength(1);
  });

  it("drops a part that supplies nothing", () => {
    expect(hardnessParts(epsom, cacl2, 0, 80, 1).map((p) => p.salt.id)).toEqual(["epsom-salt"]);
    expect(hardnessParts(epsom, cacl2, 100, 80, 1).map((p) => p.salt.id)).toEqual(["calcium-chloride"]);
  });

  it("clamps out-of-range percents", () => {
    expect(hardnessParts(epsom, cacl2, 150, 80, 1).map((p) => p.salt.id)).toEqual(["calcium-chloride"]);
    expect(hardnessParts(epsom, cacl2, -5, 80, 1).map((p) => p.salt.id)).toEqual(["epsom-salt"]);
  });
});

describe("concentrate", () => {
  const bottle = { volumeMl: 500, grams: 10 };

  it("converts grams to mL of concentrate", () => {
    // 10 g in 500 mL is 0.02 g/mL
    expect(concentrateMl(0.2, bottle)).toBeCloseTo(10);
    expect(concentrateMl(0, bottle)).toBe(0);
  });

  it("has no answer for an empty bottle", () => {
    expect(concentrateMl(0.2, { volumeMl: 500, grams: 0 })).toBeNull();
    expect(concentrateMl(0.2, { volumeMl: 0, grams: 10 })).toBeNull();
  });

  it("says how much water one bottle doses", () => {
    // 2 L needs 0.4 g; the bottle holds 10 g, so it doses 50 L
    expect(bottleCovers(bottle, 0.4, 2)).toBeCloseTo(50);
    expect(bottleCovers(bottle, 0, 2)).toBeNull();
  });
});

describe("validators", () => {
  it("parsePercent accepts 0 to 100", () => {
    expect(parsePercent(0)).toBe(0);
    expect(parsePercent("30")).toBe(30);
    expect(parsePercent(100)).toBe(100);
    expect(parsePercent(101)).toBeNull();
    expect(parsePercent(-1)).toBeNull();
    expect(parsePercent("abc")).toBeNull();
  });

  it("parseBottle needs both fields, not negative", () => {
    expect(parseBottle({ volumeMl: 500, grams: 10 })).toEqual({ volumeMl: 500, grams: 10 });
    expect(parseBottle({ volumeMl: 500, grams: 0 })).toEqual({ volumeMl: 500, grams: 0 });
    expect(parseBottle({ volumeMl: 500 })).toBeNull();
    expect(parseBottle({ volumeMl: -1, grams: 10 })).toBeNull();
    expect(parseBottle([500, 10])).toBeNull();
    expect(parseBottle("x")).toBeNull();
  });
});

describe("backup with a second hardness salt", () => {
  const base = {
    unit: "liters" as const,
    theme: "dark" as const,
    waterAmount: 1,
    hardnessSaltId: "epsom-salt",
    bufferSaltId: "baking-soda",
    customRecipes: [],
  };

  it("round-trips the salt and percent", () => {
    const plan = parseImportText(toBackupJSON({ ...base, secondHardnessSaltId: "calcium-chloride", secondHardnessPercent: 30 }));
    expect(plan?.values.secondHardnessSaltId).toBe("calcium-chloride");
    expect(plan?.values.secondHardnessPercent).toBe(30);
    expect(plan?.rejected).toEqual([]);
  });

  it("accepts null as no second salt", () => {
    const plan = parseImportText(toBackupJSON({ ...base, secondHardnessSaltId: null }));
    expect(plan?.values.secondHardnessSaltId).toBeNull();
    expect(plan?.applied).toContain("second hardness salt");
  });

  it("rejects a buffer salt or a bad percent", () => {
    const plan = parseImportText(JSON.stringify({ ...base, secondHardnessSaltId: "baking-soda", secondHardnessPercent: 300 }));
    expect(plan?.values.secondHardnessSaltId).toBeUndefined();
    expect(plan?.rejected).toEqual(["second hardness salt", "second hardness share"]);
  });

  it("leaves both out for an older backup", () => {
    const plan = parseImportText(JSON.stringify(base));
    expect("secondHardnessSaltId" in (plan?.values ?? {})).toBe(false);
  });
});

describe("recipeText", () => {
  it("lists each hardness salt with its share when mixed", () => {
    const parts = hardnessParts(epsom, cacl2, 30, 80, 1);
    const text = recipeText({ name: "Mix", gh: 80, kh: 40 }, 1, "liters", parts, getBufferSalt("baking-soda"), 0.067);
    expect(text).toContain("• 0.138g Epsom Salt (70% of GH)");
    expect(text).toContain("• 0.027g Calcium Chloride (anhydrous) (30% of GH)");
    expect(text).toContain("• 0.067g Baking Soda");
  });

  it("has no share note with one hardness salt", () => {
    const parts = hardnessParts(epsom, null, 30, 80, 1);
    const text = recipeText({ name: "One", gh: 80, kh: 40 }, 1, "liters", parts, getBufferSalt("baking-soda"), 0.067);
    expect(text).toContain("• 0.197g Epsom Salt\n");
  });
});
