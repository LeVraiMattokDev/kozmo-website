"use client";

// One shared view of "who is signed in" for every component on the page,
// kept in memory only. Other tabs are told to re-check through a
// BroadcastChannel message that carries no account data.

import { useEffect, useSyncExternalStore } from "react";
import { api, isApiError, type Profile } from "./api";

export type AccountState =
  | { status: "loading" }
  | { status: "signed-in"; profile: Profile }
  | { status: "signed-out" }
  /** The page is served without the account service (for example `next dev`). */
  | { status: "unavailable" }
  | { status: "error" };

const LOADING: AccountState = { status: "loading" };
const CHANNEL = "kozmo-account";

let state: AccountState = LOADING;
let generation = 0;
let inflight: Promise<AccountState> | null = null;
let channel: BroadcastChannel | null = null;
const listeners = new Set<() => void>();

function publish(next: AccountState) {
  state = next;
  for (const listener of listeners) listener();
}

function connect() {
  if (channel || typeof BroadcastChannel === "undefined") return;
  try {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = () => void refreshAccount();
  } catch {
    channel = null;
  }
}

function announce() {
  try {
    channel?.postMessage("changed");
  } catch {
    // Other tabs re-check on their next load.
  }
}

/** Asks the server who is signed in. Concurrent calls share one request. */
export function refreshAccount(): Promise<AccountState> {
  if (inflight) return inflight;
  const started = generation;
  inflight = api
    .me()
    .then(
      (profile): AccountState => ({ status: "signed-in", profile }),
      (error): AccountState => {
        if (!isApiError(error)) return { status: "error" };
        if (error.code === "authentication_required")
          return { status: "signed-out" };
        if (error.status === 404 || error.code === "invalid_response")
          return { status: "unavailable" };
        return { status: "error" };
      },
    )
    .then((next) => {
      // A sign-in or sign-out on this page wins over an older check.
      if (generation === started) publish(next);
      return state;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Records a profile returned by sign-in, registration or an update. */
export function setSignedIn(profile: Profile) {
  generation += 1;
  publish({ status: "signed-in", profile });
  announce();
}

/** Records that this browser no longer has a session. */
export function setSignedOut() {
  generation += 1;
  publish({ status: "signed-out" });
  announce();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  connect();
  return () => listeners.delete(listener);
}

export function useAccount(): AccountState {
  const current = useSyncExternalStore(
    subscribe,
    () => state,
    () => LOADING,
  );
  useEffect(() => {
    if (state.status === "loading") void refreshAccount();
    // Pages restored from the back-forward cache may show a stale session.
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) void refreshAccount();
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);
  return current;
}
