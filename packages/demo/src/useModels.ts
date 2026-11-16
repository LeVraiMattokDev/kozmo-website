import { useEffect, useSyncExternalStore } from "react";
import { CORE_LIMITS, validModelId } from "@kozmo/types";
import type { CoreLimits, KozmoAdapter, ModelCatalogItem } from "@kozmo/types";

type CatalogState = {
  models: ModelCatalogItem[];
  workspaceDefault: string;
  limits: CoreLimits;
  loading: boolean;
  loaded: boolean;
  error: string;
};
const empty: CatalogState = {
  models: [],
  workspaceDefault: "",
  limits: CORE_LIMITS,
  loading: false,
  loaded: false,
  error: "",
};
type Store = {
  state: CatalogState;
  listeners: Set<() => void>;
  pending?: Promise<void>;
};
const stores = new WeakMap<KozmoAdapter, Store>();
function getStore(adapter: KozmoAdapter) {
  let store = stores.get(adapter);
  if (!store) {
    store = { state: empty, listeners: new Set() };
    stores.set(adapter, store);
  }
  return store;
}
function publish(store: Store, patch: Partial<CatalogState>) {
  store.state = { ...store.state, ...patch };
  store.listeners.forEach((listener) => listener());
}
export function modelSelectable(model?: ModelCatalogItem) {
  return (
    model?.availability === "available" || model?.availability === "unverified"
  );
}
/** A custom CLI selection is explicitly unverified; it inherits installation/auth failures from its connection. */
export function modelForSelection(
  id: string,
  models: ModelCatalogItem[],
): ModelCatalogItem | undefined {
  const found = models.find((model) => model.id === id);
  if (found) return found;
  const providerId = id.split("/")[0];
  if (!validModelId(id) || !["codex", "claude", "gemini"].includes(providerId))
    return undefined;
  const connection = models.find(
    (model) =>
      model.providerId === providerId && model.source === "subscription",
  );
  if (!connection) return undefined;
  return {
    ...connection,
    id,
    label: id.slice(providerId.length + 1),
    selectionKind: "explicit-model",
    availability:
      connection.availability === "available"
        ? "unverified"
        : connection.availability,
    reason: modelSelectable(connection)
      ? "Custom CLI model ID; availability will be checked when used."
      : connection.reason,
  };
}
export const availabilityLabel: Record<
  ModelCatalogItem["availability"],
  string
> = {
  available: "Available",
  "sign-in-required": "Sign-in needed",
  unverified: "Not verified",
  offline: "Offline",
  "not-configured": "Not connected",
  missing: "Unavailable",
  checking: "Checking…",
};
export const sourceLabel = {
  subscription: "Subscription",
  api: "API",
  local: "Local",
};
export function modelLabel(id: string, models: ModelCatalogItem[] = []) {
  return (
    models.find((model) => model.id === id)?.label ||
    (id === "demo" ? "Demo model" : id || "No model selected")
  );
}
async function readCatalog(adapter: KozmoAdapter, refresh = false) {
  const store = getStore(adapter);
  if (store.pending) return store.pending;
  publish(store, { loading: true, error: "" });
  store.pending = (async () => {
    try {
      if (!adapter.listModels || !adapter.getModelSettings)
        throw new Error(
          "This Core needs an update to provide model selection. Open Connection to choose another Core.",
        );
      const [models, limits] = await Promise.all([
        refresh && adapter.refreshModels
          ? adapter.refreshModels()
          : adapter.listModels(),
        adapter.limits?.() ?? Promise.resolve(CORE_LIMITS),
      ]);
      // Catalog resolution can initialize a migrated workspace's empty default.
      const settings = await adapter.getModelSettings();
      publish(store, {
        models,
        workspaceDefault: settings.defaultModel,
        limits,
        loaded: true,
      });
    } catch (error) {
      publish(store, {
        error:
          error instanceof Error
            ? error.message
            : "Couldn't load models. Your saved selection is unchanged.",
      });
    } finally {
      publish(store, { loading: false });
      store.pending = undefined;
    }
  })();
  return store.pending;
}
/** One catalog/default cache per connected adapter, shared by chat, setup and bot settings. */
export function useModels(adapter: KozmoAdapter | null) {
  const store = adapter ? getStore(adapter) : null;
  const state = useSyncExternalStore(
    (listener) => {
      store?.listeners.add(listener);
      return () => {
        store?.listeners.delete(listener);
      };
    },
    () => store?.state ?? empty,
    () => empty,
  );
  useEffect(() => {
    if (adapter && !getStore(adapter).state.loaded) void readCatalog(adapter);
  }, [adapter]);
  return {
    ...state,
    recentScope:
      adapter?.mode === "demo"
        ? "demo"
        : adapter && "baseUrl" in adapter
          ? String(adapter.baseUrl)
          : "session",
    refresh: () => (adapter ? readCatalog(adapter, true) : Promise.resolve()),
    reload: () => (adapter ? readCatalog(adapter) : Promise.resolve()),
    setDefault: async (defaultModel: string) => {
      if (!adapter?.setModelSettings)
        throw new Error(
          "Reconnect to an updated Core to save a workspace default.",
        );
      const settings = await adapter.setModelSettings({ defaultModel });
      publish(getStore(adapter), { workspaceDefault: settings.defaultModel });
    },
  };
}
export type ModelCatalog = ReturnType<typeof useModels>;
