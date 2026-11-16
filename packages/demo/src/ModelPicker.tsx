import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Check, ChevronDown, RefreshCw, Search, X } from "lucide-react";
import { SurfaceDialog } from "./SurfaceDialog";
import { validModelId } from "@kozmo/types";
import type { ModelCatalogItem, Provider } from "@kozmo/types";
import {
  availabilityLabel,
  modelLabel,
  modelForSelection,
  modelSelectable,
  sourceLabel,
} from "./useModels";

export type ModelPickerProps = {
  value: string;
  onChange: (value: string) => void | Promise<void>;
  models: ModelCatalogItem[];
  providers?: Provider[];
  inherited?: { label: string; model: string };
  compact?: boolean;
  scope?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  recentScope?: string;
  onManage?: (providerId?: string) => void;
  onRefresh?: () => void | Promise<void>;
  onSaveBotDefault?: (model: string) => Promise<void>;
  botName?: string;
};
export function ModelPicker({
  value,
  onChange,
  models,
  providers = [],
  inherited,
  compact = false,
  scope,
  disabled = false,
  loading = false,
  error = "",
  recentScope = "session",
  onManage,
  onRefresh,
  onSaveBotDefault,
  botName = "this bot",
}: ModelPickerProps) {
  const uid = useId().replace(/:/g, "");
  const panelId = `${uid}-models`;
  const listId = `${uid}-list`;
  const anchor = `--model-${uid}`;
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pending, setPending] = useState(false);
  const [localError, setLocalError] = useState("");
  const [custom, setCustom] = useState("");
  const [saveDefault, setSaveDefault] = useState(false);
  const [recents, setRecents] = useState<string[]>([]);
  const native =
    typeof HTMLElement !== "undefined" &&
    "showPopover" in HTMLElement.prototype;
  const demo = models.some((model) => model.id === "demo");
  const effective = value || inherited?.model || "";
  const selected = modelForSelection(effective, models);
  const connectionName = (id: string) =>
    providers.find((provider) => provider.id === id)?.name || id;
  useEffect(() => {
    try {
      setRecents(
        JSON.parse(
          localStorage.getItem(`kozmo:recent-models:${recentScope}`) || "[]",
        )
          .filter((item: unknown) => typeof item === "string")
          .slice(0, 5),
      );
    } catch {
      setRecents([]);
    }
  }, [recentScope]);
  const currentMissing: ModelCatalogItem | undefined =
    effective && !selected
      ? {
          id: effective,
          providerId: effective.split("/")[0],
          label: effective,
          source: "api",
          selectionKind: "explicit-model",
          availability: "missing",
          reason:
            "This saved model is no longer in the catalog. Connect it again or choose another model.",
          checkedAt: null,
        }
      : undefined;
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = models.filter((model) =>
      `${model.label} ${model.id} ${model.providerId} ${providers.find((p) => p.id === model.providerId)?.name || ""} ${providers.find((p) => p.id === model.providerId)?.kind || ""}`
        .toLowerCase()
        .includes(q),
    );
    const result: { label: string; items: ModelCatalogItem[] }[] = [];
    if (!q) {
      const recent = recents
        .map((id) => models.find((model) => model.id === id))
        .filter((model): model is ModelCatalogItem => !!model);
      if (recent.length) result.push({ label: "Recent", items: recent });
    }
    for (const id of new Set(matches.map((model) => model.providerId)))
      result.push({
        label: providers.find((provider) => provider.id === id)?.name || id,
        items: matches.filter((model) => model.providerId === id),
      });
    return result;
  }, [models, providers, query, recents]);
  const preserved =
    currentMissing ||
    (!models.some((model) => model.id === effective) ||
    !modelSelectable(selected)
      ? selected
      : undefined);
  const options = [
    ...(!query && inherited
      ? [
          {
            key: "inherit",
            value: "",
            label: inherited.label,
            detail: modelLabel(inherited.model, models),
            model: undefined as ModelCatalogItem | undefined,
          },
        ]
      : []),
    ...(!query && preserved
      ? [
          {
            key: "saved",
            value: preserved.id,
            label: preserved.label,
            detail: preserved.reason,
            model: preserved,
          },
        ]
      : []),
    ...groups.flatMap((group, groupIndex) =>
      group.items.map((model) => ({
        key: `${groupIndex}-${model.id}`,
        value: model.id,
        label: model.label,
        detail: model.id,
        model,
      })),
    ),
  ];
  const optionId = (index: number) => `${uid}-option-${index}`;
  const close = (restore = true) => {
    if (native) panel.current?.hidePopover();
    setOpen(false);
    if (restore) trigger.current?.focus();
  };
  useEffect(() => {
    if (!compact) return;
    const reveal = () => {
      if (disabled) return;
      setQuery("");
      setLocalError("");
      if (native) panel.current?.showPopover();
      setOpen(true);
    };
    window.addEventListener("kozmo:choose-model", reveal);
    return () => window.removeEventListener("kozmo:choose-model", reveal);
  }, [compact, disabled, native]);
  const choose = async (id: string) => {
    if (pending || disabled) return;
    setPending(true);
    setLocalError("");
    try {
      await onChange(id);
      if (id) {
        const next = [id, ...recents.filter((recent) => recent !== id)].slice(
          0,
          5,
        );
        setRecents(next);
        try {
          localStorage.setItem(
            `kozmo:recent-models:${recentScope}`,
            JSON.stringify(next),
          );
        } catch {
          /* Recents are optional. */
        }
      }
      close();
    } catch (error) {
      setLocalError(
        error instanceof Error
          ? error.message
          : "Couldn't save this model. Try again.",
      );
    } finally {
      setPending(false);
    }
  };
  useLayoutEffect(() => {
    if (!open) return;
    const position = () => {
      const box = trigger.current?.getBoundingClientRect();
      const menu = panel.current;
      if (!box || !menu || CSS.supports("position-area: block-end")) return;
      const width = Math.min(440, window.innerWidth - 24);
      menu.style.left = `${Math.max(12, Math.min(box.left, window.innerWidth - width - 12))}px`;
      const below = window.innerHeight - box.bottom;
      menu.style.top = `${Math.max(12, below > Math.min(520, window.innerHeight * 0.6) ? box.bottom + 8 : box.top - Math.min(menu.offsetHeight, window.innerHeight - 24) - 8)}px`;
    };
    position();
    search.current?.focus();
    window.addEventListener("resize", position);
    const dismiss = (event: PointerEvent) => {
      if (
        !native &&
        !panel.current?.contains(event.target as Node) &&
        !trigger.current?.contains(event.target as Node)
      )
        close(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => {
      window.removeEventListener("resize", position);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [open, native]);
  useEffect(() => {
    setActive(0);
  }, [query]);
  useEffect(() => {
    if (open)
      document
        .getElementById(optionId(active))
        ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);
  const manage = (id?: string) => {
    close(false);
    onManage?.(id);
  };
  const recovery = [
    ...new Map(
      models
        .filter((model) => !modelSelectable(model))
        .map((model) => [model.providerId, model]),
    ).values(),
  ];
  let offset = !query && inherited ? 1 : 0;
  const renderOption = (index: number) => {
    const option = options[index];
    if (!option) return null;
    const unavailable = option.model && !modelSelectable(option.model);
    return (
      <div
        key={option.key}
        id={optionId(index)}
        role="option"
        aria-selected={value === option.value}
        aria-disabled={unavailable || pending || undefined}
        className={`kd-model-option ${active === index ? "is-active" : ""}`}
        onPointerMove={() => setActive(index)}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (!unavailable) void choose(option.value);
        }}
      >
        <Check
          size={16}
          className={value === option.value ? "is-checked" : "is-unchecked"}
          aria-hidden="true"
        />
        <span className="kd-model-option-text">
          <strong>{option.label}</strong>
          <small>{option.detail}</small>
          {option.model && option.model.availability !== "available" && (
            <small className="kd-model-reason">
              {availabilityLabel[option.model.availability]}
              {` · ${option.model.reason}`}
            </small>
          )}
        </span>
        {option.model && (
          <span className="kd-model-source">
            {option.model.id === "demo"
              ? "Scripted"
              : sourceLabel[option.model.source]}
            <small>
              {option.model.availability === "available" &&
              option.model.source === "subscription"
                ? "Signed in"
                : availabilityLabel[option.model.availability]}
            </small>
          </span>
        )}
      </div>
    );
  };
  return (
    <div className={`kd-model-picker ${compact ? "is-compact" : ""}`}>
      <button
        ref={trigger}
        type="button"
        className="kd-model-trigger"
        style={{ anchorName: anchor } as React.CSSProperties}
        aria-label={`Select model${scope ? ` · ${scope}` : ""}: ${modelLabel(effective, models)}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={panelId}
        disabled={disabled || pending}
        title={
          disabled
            ? "Stop the response before changing models."
            : selected?.reason
        }
        onClick={() => {
          if (open) close();
          else {
            setQuery("");
            setLocalError("");
            if (native) panel.current?.showPopover();
            setOpen(true);
          }
        }}
      >
        <span>
          <strong>
            {!compact && !value && inherited
              ? inherited.label.replace(/^Use /, "")
              : modelLabel(effective, models)}
          </strong>
          {!compact && (
            <small>
              {!value && inherited
                ? modelLabel(inherited.model, models)
                : selected
                  ? `${connectionName(selected.providerId)} · ${availabilityLabel[selected.availability]}`
                  : "Connect AI to choose a model"}
            </small>
          )}
        </span>
        {compact && scope && <span className="kd-model-scope">· {scope}</span>}
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      <div
        ref={panel}
        id={panelId}
        popover={native ? "auto" : undefined}
        hidden={!native && !open}
        className="kd-model-popover"
        style={{ positionAnchor: anchor } as React.CSSProperties}
        onToggle={(event) => {
          const next = event.newState === "open";
          setOpen(next);
          if (next) requestAnimationFrame(() => search.current?.focus());
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
      >
        <div className="kd-model-popover-head">
          <h3>Choose a model</h3>
          <button
            type="button"
            className="kd-icon-btn"
            aria-label="Close model picker"
            onClick={() => close()}
          >
            <X size={16} />
          </button>
        </div>
        <label className="kd-model-search">
          <Search size={16} aria-hidden="true" />
          <input
            ref={search}
            role="combobox"
            aria-label="Search models or providers"
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={open}
            aria-activedescendant={
              options[active] ? optionId(active) : undefined
            }
            value={query}
            placeholder="Search models or providers…"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              const moves: Record<string, number> = {
                ArrowDown: active + 1,
                ArrowUp: active - 1,
                Home: 0,
                End: options.length - 1,
                PageDown: active + 6,
                PageUp: active - 6,
              };
              if (event.key in moves) {
                event.preventDefault();
                setActive(
                  Math.max(0, Math.min(options.length - 1, moves[event.key])),
                );
              }
              if (event.key === "Enter") {
                event.preventDefault();
                const option = options[active];
                if (option && (!option.model || modelSelectable(option.model)))
                  void choose(option.value);
              }
            }}
          />
        </label>
        {(error || localError) && (
          <p className="kd-error-text" role="alert">
            {localError || error}
          </p>
        )}
        {loading && (
          <p className="kd-settings-note" role="status">
            Checking connections…
          </p>
        )}
        <div
          id={listId}
          role="listbox"
          aria-label="Models"
          aria-busy={loading || pending}
          className="kd-model-results"
        >
          {!query && inherited && renderOption(0)}
          {!query && preserved && renderOption(offset++)}
          {groups.map((group, index) => {
            const start = offset;
            offset += group.items.length;
            return (
              <div
                role="group"
                aria-labelledby={`${uid}-group-${index}`}
                key={`${index}-${group.label}`}
              >
                <div
                  id={`${uid}-group-${index}`}
                  className="kd-model-group-label"
                >
                  {group.label}
                </div>
                {group.items.map((_, i) => renderOption(start + i))}
              </div>
            );
          })}
        </div>
        {!groups.length && (
          <p className="kd-model-empty">
            {query
              ? `No models match “${query}”.`
              : loading
                ? "Loading models…"
                : "Connect AI to start chatting."}
            {query && (
              <button
                className="kd-text-btn"
                type="button"
                onClick={() => setQuery("")}
              >
                Clear search
              </button>
            )}
          </p>
        )}
        {onManage && recovery.length > 0 && (
          <div className="kd-model-recovery">
            {recovery.map((model) => (
              <button
                key={model.providerId}
                type="button"
                className="kd-text-btn"
                onClick={() => manage(model.providerId)}
              >
                {model.availability === "sign-in-required"
                  ? "Sign in"
                  : model.availability === "offline"
                    ? "Retry"
                    : "Connect"}{" "}
                · {connectionName(model.providerId)}
              </button>
            ))}
          </div>
        )}
        {!demo && (
          <details className="kd-model-advanced">
            <summary>Enter model ID…</summary>
            <label className="kd-field">
              Provider-qualified model ID
              <input
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
                placeholder="provider/model"
                spellCheck={false}
              />
            </label>
            <p>Availability will be checked when used.</p>
            <button
              type="button"
              className="kd-button"
              onClick={() => {
                if (!validModelId(custom.trim()))
                  setLocalError(
                    "Use a provider-qualified ID, such as codex/model-name.",
                  );
                else void choose(custom.trim());
              }}
            >
              Use model ID
            </button>
          </details>
        )}
        {demo && (
          <p className="kd-settings-note">
            Scripted playback only. Real models are available in the desktop
            app.
          </p>
        )}
        <div className="kd-model-footer">
          {compact && value && onSaveBotDefault && (
            <button
              type="button"
              className="kd-text-btn"
              disabled={disabled || pending || !modelSelectable(selected)}
              onClick={() => {
                close(false);
                setLocalError("");
                setSaveDefault(true);
              }}
            >
              Save as {botName}'s default…
            </button>
          )}
          {onManage && (
            <button
              type="button"
              className="kd-text-btn"
              onClick={() => manage()}
            >
              {demo ? "Demo model settings" : "Manage connections"}
            </button>
          )}
          <button
            className="kd-text-btn"
            type="button"
            disabled={!onRefresh || loading}
            onClick={() => void onRefresh?.()}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>
      {saveDefault && (
        <SurfaceDialog
          title={`Change ${botName}'s default?`}
          onClose={() => {
            if (!pending) setSaveDefault(false);
          }}
        >
          <p>
            Use {modelLabel(value, models)} in new chats and chats following{" "}
            {botName}'s default?
          </p>
          {localError && (
            <p className="kd-error-text" role="alert">
              {localError}
            </p>
          )}
          <div className="kd-dialog-actions">
            <button
              type="button"
              className="kd-button"
              disabled={pending}
              onClick={() => setSaveDefault(false)}
            >
              Keep current default
            </button>
            <button
              type="button"
              className="kd-button primary"
              disabled={pending}
              onClick={async () => {
                setPending(true);
                setLocalError("");
                try {
                  await onSaveBotDefault?.(value);
                  setSaveDefault(false);
                  trigger.current?.focus();
                } catch (error) {
                  setLocalError(
                    error instanceof Error
                      ? error.message
                      : "Couldn't save this bot's default. Try again.",
                  );
                } finally {
                  setPending(false);
                }
              }}
            >
              {pending ? "Saving…" : "Save bot default"}
            </button>
          </div>
        </SurfaceDialog>
      )}
    </div>
  );
}
