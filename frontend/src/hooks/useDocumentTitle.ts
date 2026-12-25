import { useEffect } from 'react';

/**
 * Dynamically updates document.title for the active page, restoring previous title on unmount.
 */
export function useDocumentTitle(title?: string | null): void {
  useEffect(() => {
    const previousTitle = document.title;
    if (title && title.trim()) {
      document.title = `${title.trim()} — DevTrace`;
    } else {
      document.title = 'DevTrace — BUILD · TRACK · SHIP';
    }

    return () => {
      document.title = previousTitle;
    };
  }, [title]);
}
