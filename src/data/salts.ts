export type SaltPurpose = "hardness" | "buffer";

export interface Salt {
  id: string;
  commonName: string;
  formula: string;
  purpose: SaltPurpose;
  /** mg of salt per liter for 1 ppm (mg/L) as CaCO3 of GH or KH */
  calcAmount: number;
  /** Molar mass in g/mol, used by the tests to check calcAmount */
  molarMass: number;
  /** Alkalinity equivalents per formula unit (bicarbonates carry one, CaCO3 two) */
  equivalents: 1 | 2;
}

export const SALTS: Salt[] = [
  {
    id: "epsom-salt",
    commonName: "Epsom Salt",
    formula: "MgSO4·7H2O",
    purpose: "hardness",
    calcAmount: 2.4627,
    molarMass: 246.47,
    equivalents: 2,
  },
  {
    id: "calcium-chloride",
    commonName: "Calcium Chloride (anhydrous)",
    formula: "CaCl2",
    purpose: "hardness",
    calcAmount: 1.1088,
    molarMass: 110.98,
    equivalents: 2,
  },
  {
    id: "calcium-chloride-dihydrate",
    commonName: "Calcium Chloride Dihydrate",
    formula: "CaCl2·2H2O",
    purpose: "hardness",
    calcAmount: 1.4689,
    molarMass: 147.01,
    equivalents: 2,
  },
  {
    id: "magnesium-chloride",
    commonName: "Magnesium Chloride",
    formula: "MgCl2·6H2O",
    purpose: "hardness",
    calcAmount: 2.0312,
    molarMass: 203.3,
    equivalents: 2,
  },
  {
    id: "baking-soda",
    commonName: "Baking Soda",
    formula: "NaHCO3",
    purpose: "buffer",
    calcAmount: 1.6787,
    molarMass: 84.007,
    equivalents: 1,
  },
  {
    id: "potassium-bicarbonate",
    commonName: "Potassium Bicarbonate",
    formula: "KHCO3",
    purpose: "buffer",
    calcAmount: 2.0006,
    molarMass: 100.115,
    equivalents: 1,
  },
];

export const HARDNESS_SALTS = SALTS.filter((s) => s.purpose === "hardness");
export const BUFFER_SALTS = SALTS.filter((s) => s.purpose === "buffer");

/** The hardness salt with this ID, or the first hardness salt. Never a buffer. */
export const getHardnessSalt = (id: string): Salt =>
  HARDNESS_SALTS.find((s) => s.id === id) ?? HARDNESS_SALTS[0];

/** The buffer salt with this ID, or the first buffer salt. Never a hardness salt. */
export const getBufferSalt = (id: string): Salt =>
  BUFFER_SALTS.find((s) => s.id === id) ?? BUFFER_SALTS[0];
