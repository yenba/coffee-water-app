import type { Salt } from "../data/salts";

/** US liquid gallon in liters */
export const GALLONS_TO_LITERS = 3.78541178;

export type Unit = "liters" | "gallons";

/** Convert water amount to liters based on selected unit */
export const toliters = (amount: number, unit: Unit): number =>
  unit === "gallons" ? amount * GALLONS_TO_LITERS : amount;

/** Forward calc: given target GH/KH (ppm as CaCO3), grams of salt needed */
export const calcGrams = (
  calcAmount: number,
  targetValue: number,
  waterLiters: number,
): number => (calcAmount * targetValue * waterLiters) / 1000;

/**
 * Reverse calc: given grams of salt, the resulting GH/KH (ppm as CaCO3).
 * Returns null when there is no answer (no water, or an unknown factor).
 */
export const calcGHKH = (
  grams: number,
  calcAmount: number,
  waterLiters: number,
): number | null => {
  if (!(waterLiters > 0) || !(calcAmount > 0) || !Number.isFinite(grams)) return null;
  return (grams * 1000) / (calcAmount * waterLiters);
};

/** Format a number to N decimal places */
export const formatNumber = (value: number, decimals: number = 3): string =>
  value.toFixed(decimals);

/** Format an amount with up to `decimals` places and no trailing zeros (0.25, 1, 2.5) */
export const formatAmount = (value: number, decimals: number = 3): string =>
  String(Number(value.toFixed(decimals)));

export const unitShort = (unit: Unit): string => (unit === "liters" ? "L" : "US gal");

/** One hardness salt's part of a recipe's GH. */
export interface HardnessPart {
  salt: Salt;
  /** Fraction of the recipe's GH this salt supplies, 0 to 1 */
  share: number;
  grams: number;
}

/**
 * Split a recipe's GH between the main hardness salt and an optional second
 * one. `secondPercent` is the percent of GH the second salt supplies. With no
 * second salt (or the same salt twice) the main salt supplies all of it.
 * Parts that supply nothing are left out.
 */
export function hardnessParts(
  main: Salt,
  second: Salt | null,
  secondPercent: number,
  gh: number,
  waterLiters: number,
): HardnessPart[] {
  const secondShare = second && second.id !== main.id
    ? Math.min(Math.max(secondPercent, 0), 100) / 100
    : 0;
  const parts: HardnessPart[] = [
    { salt: main, share: 1 - secondShare, grams: 0 },
    ...(second && secondShare > 0 ? [{ salt: second, share: secondShare, grams: 0 }] : []),
  ];
  return parts
    .filter((p) => p.share > 0)
    .map((p) => ({ ...p, grams: calcGrams(p.salt.calcAmount, gh * p.share, waterLiters) }));
}

/** A bottle of concentrate: this many grams of one salt dissolved to this volume. */
export interface Bottle {
  volumeMl: number;
  grams: number;
}

/** mL of concentrate that holds `grams` of salt, or null for an empty bottle. */
export const concentrateMl = (grams: number, bottle: Bottle): number | null =>
  bottle.grams > 0 && bottle.volumeMl > 0 ? (grams * bottle.volumeMl) / bottle.grams : null;

/**
 * How much water one full bottle doses, in the unit of `waterAmount`, when
 * `waterAmount` of water needs `grams` of salt. Null when no salt is needed.
 */
export const bottleCovers = (bottle: Bottle, grams: number, waterAmount: number): number | null =>
  grams > 0 ? (waterAmount * bottle.grams) / grams : null;
