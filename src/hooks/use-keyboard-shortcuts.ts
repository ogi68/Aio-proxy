import { useEffect } from 'react';

type Handler = (e: KeyboardEvent) => void;

/**
 * Registers a global keyboard shortcut. The handler receives the
 * originating KeyboardEvent. The shortcut is skipped when typing
 * inside an input/textarea/contenteditable element so the user can
 * use the keys normally in the search box.
 */
export function useKeyboardShortcut(
  key: string | string[],
  handler: Handler,
  options: { ctrl?: boolean; meta?: boolean; shift?: boolean; alt?: boolean; enabled?: boolean } = {}
) {
  const { ctrl = false, meta = false, shift = false, alt = false, enabled = true } = options;
  const keys = Array.isArray(key) ? key : [key];

  useEffect(() => {
    if (!enabled) return;
    const listener = (e: KeyboardEvent) => {
      // Skip if the user is typing in a form field
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName?.toLowerCase();
        if (
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          target.isContentEditable
        ) {
          return;
        }
      }
      if (ctrl && !(e.ctrlKey || e.metaKey)) return;
      if (meta && !e.metaKey) return;
      if (shift && !e.shiftKey) return;
      if (alt && !e.altKey) return;
      if (keys.includes(e.key.toLowerCase()) || keys.includes(e.key)) {
        e.preventDefault();
        handler(e);
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [keys.join('|'), ctrl, meta, shift, alt, enabled, handler]);
}