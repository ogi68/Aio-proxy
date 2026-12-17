import { useEffect, useState } from 'react';

/**
 * Returns a value that only updates after the given delay has passed
 * without any further changes. Useful for search inputs to avoid
 * re-filtering on every keystroke.
 */
export function</think>/use-debounced-value.ts" description="Create generic debounce hook for search input">
import { useEffect, useState } from 'react';

/**
 * Returns a value that only updates after the given delay has passed
 * without any further changes. Useful for search inputs to avoid
 * re-filtering on every keystroke.
 */
export function<think> useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
</think> useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
<think>＜/dyad-write>
```

So the file should have been created. But the error suggests it doesn't exist. This might be a transient issue or the file was not actually saved. Let me re-create it just to be sure.

Also, looking at the error message more carefully -</think>