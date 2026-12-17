import { useEffect, useState } from 'react';

/**
 * Returns a value that only updates after the given delay has passed
 * without any further changes. Useful for search inputs to avoid
 * re-filtering on every keystroke.
 */
export function useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}