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
