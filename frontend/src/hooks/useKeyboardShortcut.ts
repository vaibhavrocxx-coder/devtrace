import { useEffect } from 'react';

export interface KeyboardShortcutOptions {
  ignoreInputs?: boolean;
  metaOrCtrl?: boolean;
  enabled?: boolean;
}

export function useKeyboardShortcut(
  key: string,
  handler: (e: KeyboardEvent) => void,
  options: KeyboardShortcutOptions = {}
) {
  const { ignoreInputs = true, metaOrCtrl = false, enabled = true } = options;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (ignoreInputs) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
        ) {
          return;
        }
      }

      if (metaOrCtrl) {
        if (!(e.metaKey || e.ctrlKey)) return;
      } else {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
      }

      if (e.key.toLowerCase() === key.toLowerCase()) {
        e.preventDefault();
        handler(e);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [key, handler, ignoreInputs, metaOrCtrl, enabled]);
}
