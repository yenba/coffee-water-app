import { describe, expect, it } from "vitest";
import { BUFFER_SALTS, HARDNESS_SALTS, SALTS, getBufferSalt, getHardnessSalt } from "./salts";

const CACO3 = 100.087; // g/mol

describe("salt factors", () => {
  // mg of salt per liter for 1 ppm as CaCO3. A Ca/Mg salt gives one CaCO3
  // equivalent per formula unit; a bicarbonate gives half of one.
  it.each(SALTS.map((s) => [s.id, s] as const))("%s matches its molar mass", (_id, salt) => {
    const expected = (salt.molarMass * (2 / salt.equivalents)) / CACO3;
    expect(Math.abs(salt.calcAmount - expected) / expected).toBeLessThan(1e-3);
  });

  it("has unique IDs", () => {
    expect(new Set(SALTS.map((s) => s.id)).size).toBe(SALTS.length);
  });
});

describe("salt lookup by purpose", () => {
  it("finds a salt of the right purpose", () => {
    expect(getHardnessSalt("calcium-chloride-dihydrate").formula).toBe("CaCl2·2H2O");
    expect(getBufferSalt("potassium-bicarbonate").formula).toBe("KHCO3");
  });

  it("never returns a buffer for hardness or the reverse", () => {
    expect(getHardnessSalt("baking-soda")).toBe(HARDNESS_SALTS[0]);
    expect(getBufferSalt("epsom-salt")).toBe(BUFFER_SALTS[0]);
    expect(getBufferSalt("renamed-salt").purpose).toBe("buffer");
  });
});
