import { describe, expect, it } from "vitest";
import { decodeBackupCode, encodeBackupCode, parseImportText, type BackupData } from "./backup";

const data: BackupData = {
  unit: "gallons",
  theme: "light",
  waterAmount: 2.5,
  hardnessSaltId: "magnesium-chloride",
  bufferSaltId: "potassium-bicarbonate",
  customRecipes: [{ name: "Morning ☕ – Ελληνικά", gh: 70, kh: 35 }],
};

describe("text code", () => {
  it("round-trips names outside Latin-1", () => {
    const plan = parseImportText(encodeBackupCode(data));
    expect(plan?.customRecipes).toEqual(data.customRecipes);
    expect(plan?.values).toEqual({
      unit: "gallons",
      theme: "light",
      waterAmount: 2.5,
      hardnessSaltId: "magnesium-chloride",
      bufferSaltId: "potassium-bicarbonate",
    });
    expect(plan?.rejected).toEqual([]);
  });

  it("still reads old Latin-1 codes", () => {
    const old = btoa(JSON.stringify({ unit: "liters", customRecipes: [{ name: "Café", gh: 1, kh: 2 }] }));
    expect(decodeBackupCode(old)).toContain("Café");
    expect(parseImportText(old)?.customRecipes?.[0].name).toBe("Café");
  });
});

describe("import checks", () => {
  it.each(["MTIz", "[]", "{}", "not base64 !!", '{"foo":1}'])("rejects %s", (text) => {
    expect(parseImportText(text)).toBeNull();
  });

  it("reports rejected fields and keeps the good recipes", () => {
    const plan = parseImportText(
      JSON.stringify({
        unit: "furlongs",
        hardnessSaltId: "baking-soda",
        customRecipes: [{ name: "Good", gh: 1, kh: 2 }, { name: "Bad", gh: "x", kh: 2 }],
      }),
    );
    expect(plan?.values).toEqual({});
    expect(plan?.customRecipes).toEqual([{ name: "Good", gh: 1, kh: 2 }]);
    expect(plan?.applied).toEqual(["1 recipe"]);
    expect(plan?.rejected).toEqual(["unit", "hardness salt", "1 recipe (invalid, duplicate or a built-in name)"]);
  });
});
