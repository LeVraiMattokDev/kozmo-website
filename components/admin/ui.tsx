"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isSignedOut } from "../../lib/account/errors";
import { setSignedOut } from "../../lib/account/session";
import { adminErrorMessage } from "../../lib/admin/errors";
import { Loading } from "../account/AccountLayout";
import { FormError } from "../account/Form";
import type { DataState } from "../account/useApiData";

export { Dialog } from "../account/Dialog";

/** Loading and failure states for a console request, with a retry. */
export function LoadState<T>({
  state,
  onRetry,
  loading,
  children,
}: {
  state: DataState<T>;
  onRetry: () => void;
  loading: string;
  children: (data: T) => ReactNode;
}) {
  if (state.status === "loading") return <Loading>{loading}</Loading>;
  if (state.status === "failed")
    return (
      <div className="account-prompt">
        <FormError>{adminErrorMessage(state.error)}</FormError>
        <button type="button" className="site-button" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  return <>{children(state.data)}</>;
}

/**
 * Runs one console action at a time and keeps its outcome for the page. A
 * 401 marks the browser signed out, which replaces the console.
 */
export function useAction() {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const busy = useRef(false);

  const run = useCallback(
    async <T,>(
      action: () => Promise<T>,
      done?: (result: T) => string | void,
    ): Promise<{ ok: true; result: T } | { ok: false; error: unknown }> => {
      if (busy.current) return { ok: false, error: null };
      busy.current = true;
      setPending(true);
      setFailure(null);
      setStatus("");
      try {
        const result = await action();
        const message = done?.(result);
        if (message) setStatus(message);
        return { ok: true, result };
      } catch (error) {
        if (isSignedOut(error)) setSignedOut();
        setFailure(adminErrorMessage(error));
        return { ok: false, error };
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
    [],
  );

  const reset = useCallback(() => {
    setFailure(null);
    setStatus("");
  }, []);

  return { pending, failure, status, setStatus, setFailure, run, reset };
}

/** A "show more" control for cursor-paged lists. */
export function MoreButton({
  label,
  pending,
  onClick,
}: {
  label: string;
  pending: boolean;
  onClick: () => void;
}) {
  return (
    <div className="actions table-more">
      <button
        type="button"
        className="site-button"
        onClick={onClick}
        aria-disabled={pending || undefined}
      >
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? "Loading…" : label}
      </button>
    </div>
  );
}

/**
 * Loads a cursor-paged list: the first page once the caller is an
 * administrator, then older pages on request.
 */
export function usePaged<T, C>(
  load: (
    cursor: C | null,
    signal?: AbortSignal,
  ) => Promise<{ items: T[]; next: C | null }>,
) {
  const [state, setState] = useState<DataState<{ items: T[]; next: C | null }>>(
    { status: "loading" },
  );
  const [attempt, setAttempt] = useState(0);
  const [more, setMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    load(null, controller.signal).then(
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
    setMoreError(null);
    setAttempt((value) => value + 1);
  }, []);

  async function loadMore() {
    if (more || state.status !== "ready" || state.data.next === null) return;
    const current = state.data;
    setMore(true);
    setMoreError(null);
    try {
      const page = await load(current.next);
      setState({
        status: "ready",
        data: { items: [...current.items, ...page.items], next: page.next },
      });
    } catch (error) {
      if (isSignedOut(error)) setSignedOut();
      setMoreError(adminErrorMessage(error));
    } finally {
      setMore(false);
    }
  }

  const update = useCallback((change: (items: T[]) => T[]) => {
    setState((previous) =>
      previous.status === "ready"
        ? {
            status: "ready",
            data: { ...previous.data, items: change(previous.data.items) },
          }
        : previous,
    );
  }, []);

  return { state, reload, loadMore, more, moreError, update };
}

/** An identifier shown in full, in a monospace face, that wraps anywhere. */
export function Id({ children }: { children: string }) {
  return <code className="admin-id">{children}</code>;
}
