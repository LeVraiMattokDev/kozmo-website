import { useEffect, useRef, useState } from "react";

export function useUnsavedChanges(dirty: boolean) {
  const [pending, setPending] = useState<(() => void) | null>(null);
  const bypass = useRef(false);
  const guard = (action: () => void) => {
    if (dirty) setPending(() => action);
    else action();
  };
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    const navigation = (event: Event) => {
      if (bypass.current || event.defaultPrevented) return;
      const next = (event as CustomEvent<{ proceed: () => void }>).detail;
      if (!next?.proceed) return;
      event.preventDefault();
      setPending(() => next.proceed);
    };
    window.addEventListener("beforeunload", unload);
    window.addEventListener("kozmo:before-navigate", navigation);
    return () => {
      window.removeEventListener("beforeunload", unload);
      window.removeEventListener("kozmo:before-navigate", navigation);
    };
  }, [dirty]);
  return {
    guard,
    pending: !!pending,
    keep: () => setPending(null),
    discard: () => {
      setPending(null);
      bypass.current = true;
      try {
        pending?.();
      } finally {
        bypass.current = false;
      }
    },
  };
}
