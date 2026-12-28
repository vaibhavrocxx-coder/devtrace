type CacheClearFn = () => void;

const cacheClearers = new Set<CacheClearFn>();

export function registerCacheClearer(fn: CacheClearFn): () => void {
  cacheClearers.add(fn);
  return () => {
    cacheClearers.delete(fn);
  };
}

export function clearAllUserCaches(): void {
  cacheClearers.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore individual cache cleanup errors
    }
  });
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('devtrace_proj_') || k.startsWith('devtrace_overview_'))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}
