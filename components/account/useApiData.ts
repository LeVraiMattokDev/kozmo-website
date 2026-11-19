"use client";

import { useCallback, useEffect, useState } from "react";
import { isSignedOut } from "../../lib/account/errors";
import { setSignedOut } from "../../lib/account/session";

export type DataState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "failed"; error: unknown };

/**
 * Loads account data once the caller is signed in. A 401 marks the whole page
 * signed out, which swaps the content for the sign-in prompt.
 */
export function useApiData<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<DataState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => setState({ status: "ready", data }),
      (error) => {
        if (controller.signal.aborted) return;
        if (isSignedOut(error)) setSignedOut();
        setState({ status: "failed", error });
      },
    );
    return () => controller.abort();
    // `load` is fixed for the page; changing `attempt` loads again.
  }, [attempt]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);
  const replace = useCallback(
    (data: T) => setState({ status: "ready", data }),
    [],
  );
  return { state, reload, replace };
}
