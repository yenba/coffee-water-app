import { useCallback, useEffect, useRef, useState } from "react";
import { parseJSON } from "./validate";
import { safeGet, safeSet } from "./storage";

/**
 * useState that is saved to localStorage as JSON. `validate` checks the
 * stored value on load and on changes from other tabs; anything it rejects
 * (returns null for) falls back to the default.
 */
export function usePersistedState<T>(
  key: string,
  defaultValue: T,
  validate: (v: unknown) => T | null,
): [T, (value: T | ((prev: T) => T)) => void] {
  const [state, setState] = useState<T>(() => validate(parseJSON(safeGet(key))) ?? defaultValue);
  const current = useRef(state);

  useEffect(() => {
    current.current = state;
  }, [state]);

  const setPersistedState = useCallback(
    (value: T | ((prev: T) => T)) => {
      const next = value instanceof Function ? value(current.current) : value;
      current.current = next;
      setState(next);
      safeSet(key, JSON.stringify(next));
    },
    [key],
  );

  // Changes made in another tab
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === key) setState(validate(parseJSON(e.newValue)) ?? defaultValue);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [key, defaultValue, validate]);

  return [state, setPersistedState];
}
