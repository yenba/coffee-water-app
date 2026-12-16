/**
 * localStorage access that never throws. Storage can be blocked (privacy
 * settings) or full; the calculator works without it, so failures only mean
 * the value is not saved.
 */
export function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSet(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

/** Every key this app stores, for reset and the error screen. */
export const STORAGE_KEYS = {
  unit: "coffee_water_unit",
  theme: "coffee_water_theme",
  waterAmount: "coffee_water_water_amount",
  hardnessSalt: "coffee_water_hardness_salt",
  secondHardnessSalt: "coffee_water_second_hardness_salt",
  secondHardnessPercent: "coffee_water_second_hardness_percent",
  bufferSalt: "coffee_water_buffer_salt",
  recipes: "coffee_water_recipes",
  pickerSort: "coffee_water_picker_sort",
  pickerCustomFirst: "coffee_water_picker_custom_first",
  pickerMaxGH: "coffee_water_picker_max_gh",
  pickerMaxKH: "coffee_water_picker_max_kh",
  customGH: "coffee_water_custom_gh",
  customKH: "coffee_water_custom_kh",
  lookupHardnessGrams: "coffee_water_lookup_hardness_grams",
  lookupBufferGrams: "coffee_water_lookup_buffer_grams",
  lookupSecondHardnessGrams: "coffee_water_lookup_second_hardness_grams",
  concentrateRecipe: "coffee_water_concentrate_recipe",
  concentrateHardness: "coffee_water_concentrate_hardness",
  concentrateSecondHardness: "coffee_water_concentrate_second_hardness",
  concentrateBuffer: "coffee_water_concentrate_buffer",
} as const;

export function clearAllStorage(): void {
  for (const key of Object.values(STORAGE_KEYS)) safeRemove(key);
}
