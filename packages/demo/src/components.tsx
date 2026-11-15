"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
} from "react";
import {
  ArrowUp,
  Paperclip,
  Square,
  X,
  ChevronDown,
  Search,
  Check,
  Copy,
  Plus,
  Globe,
  SquareTerminal,
  FileText,
  Crown,
  Sparkles,
} from "lucide-react";
import { Logo, Mascot } from "@kozmo/ui";
import "./interactions.css";

/** Each bot keeps one colour everywhere: a few hand-picked for the starter bots, the rest from its id. */
const botPalette = [
  "#e85d9c",
  "#f2b13b",
  "#e5484d",
  "#8f6cf6",
  "#3ba6f2",
  "#a06c3c",
  "#34b89c",
  "#f0803c",
];
const starterColors: Record<string, string> = {
  kozmo: "#5b6bff",
  atlas: "#34b89c",
  ada: "#52c46c",
  muse: "#f0803c",
};
export function agentColor(id?: string) {
  if (!id) return "#5b6bff";
  if (starterColors[id]) return starterColors[id];
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return botPalette[hash % botPalette.length];
}
export const AppearanceContext = createContext<import("@kozmo/types").Agent[]>(
  [],
);
export function AgentAvatar({
  kind = "general",
  size = 36,
  id,
  appearance: preview,
}: {
  kind?: string;
  size?: number;
  id?: string;
  appearance?: import("@kozmo/types").Agent["appearance"];
}) {
  const agents = useContext(AppearanceContext);
  const appearance = preview || agents.find((a) => a.id === id)?.appearance;
  return (
    <span
      className={`agent-avatar avatar-${kind}`}
      style={{
        width: size,
        height: size,
        ["--agent-color" as string]: appearance?.color || agentColor(id),
        position: "relative",
      }}
      aria-hidden="true"
    >
      {appearance?.image ? (
        <img
          src={appearance.image}
          alt=""
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: "25%",
          }}
        />
      ) : appearance && appearance.shape !== "nomi" ? (
        <svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          fill="var(--agent-color)"
        >
          <rect
            x="10"
            y="10"
            width="80"
            height="80"
            rx={appearance.shape === "round" ? 40 : 18}
          />
          <g fill="white">
            {appearance.eyes === "code" ? (
              <path d="M38 34L25 48L38 62L43 56L35 48L43 40ZM62 34L75 48L62 62L57 56L65 48L57 40Z" />
            ) : (
              <>
                <ellipse
                  cx="36"
                  cy="48"
                  rx="6"
                  ry={appearance.eyes === "writing" ? 3 : 10}
                />
                <ellipse
                  cx="64"
                  cy="48"
                  rx={appearance.eyes === "research" ? 10 : 6}
                  ry="10"
                />
              </>
            )}
          </g>
        </svg>
      ) : (
        <Mascot kind={appearance?.eyes || kind} size={size} />
      )}
      {appearance?.accessory && appearance.accessory !== "none" && (
        <span
          style={{
            position: "absolute",
            top: -5,
            right: -3,
            color: "var(--agent-color)",
            lineHeight: 1,
          }}
        >
          {appearance.accessory === "crown" ? (
            <Crown size={size * 0.3} />
          ) : (
            <Sparkles size={size * 0.3} />
          )}
        </span>
      )}
    </span>
  );
}
const toolNames: Record<string, string> = {
  browser: "Use the browser",
  web_search: "Search the web",
  web_fetch: "Read web pages",
  shell_run: "Run commands",
  file_read: "Read files",
  file_list: "Browse folders",
  text_search: "Search files",
  file_write: "Write files",
  memory_search: "Search memory",
  memory_save: "Save memories",
  delegate_task: "Delegate tasks",
  browser_navigate: "Open a website",
  browser_click: "Click a page",
  browser_type: "Type in a page",
  browser_key: "Use browser keys",
  browser_scroll: "Scroll a page",
  browser_read: "Read the browser",
};
export function toolName(id: string, fallback = id) {
  return (
    toolNames[id] ||
    fallback.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())
  );
}

export function formatApprovalPayload(payload: Record<string, string>) {
  return JSON.stringify(
    payload,
    (key, value: unknown) => {
      if (key === "action" && typeof value === "string") {
        try {
          return JSON.parse(value) as unknown;
        } catch {
          /* Keep the original request if it is not JSON. */
        }
      }
      return value;
    },
    2,
  );
}

export function Dialog({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const backdropPress = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="kd-overlay kd-modal-host kd-interaction-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        e.currentTarget.close();
        onClose();
      }}
      onPointerDown={(e) => {
        backdropPress.current = e.target === e.currentTarget;
      }}
      onPointerUp={(e) => {
        if (backdropPress.current && e.target === e.currentTarget) onClose();
        backdropPress.current = false;
      }}
    >
      <div className={`kd-dialog ${wide ? "wide" : ""}`}>
        <div className="kd-dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button
            className="kd-icon-btn"
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="kd-empty">
      <Logo size={34} wordmark={false} />
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}
export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [status, setStatus] = React.useState<"idle" | "copied" | "error">(
    "idle",
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const feedback =
    status === "error"
      ? "Copy failed. Select the text to copy."
      : status === "copied"
        ? "Copied"
        : "";
  return (
    <span className="kd-copy-control">
      <button
        type="button"
        className="kd-icon-btn"
        aria-label={feedback || label}
        title={feedback || label}
        onClick={async () => {
          if (timer.current) clearTimeout(timer.current);
          try {
            await navigator.clipboard.writeText(text);
            setStatus("copied");
          } catch {
            setStatus("error");
          }
          timer.current = setTimeout(() => setStatus("idle"), 3000);
        }}
      >
        {status === "copied" ? (
          <Check size={14} aria-hidden="true" />
        ) : (
          <Copy size={14} aria-hidden="true" />
        )}
      </button>
      <span
        className={`kd-copy-feedback ${status === "error" ? "is-error" : ""}`}
        role="status"
      >
        {feedback}
      </span>
    </span>
  );
}

const cliModelLabels: Record<string, string> = {
  "codex/default": "Codex",
  "claude/default": "Claude Code",
  "gemini/default": "Gemini CLI",
};

export function Composer({
  value,
  onChange,
  onSend,
  busy,
  onStop,
  agents,
  agentId,
  onAgent,
  model,
  onModel,
  files,
  onFiles,
  models,
  mode,
  compact = false,
  attachmentsSupported = true,
  agentMode,
  onAgentMode,
  agentTools = [],
  hero = false,
  agentPicker = true,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  busy: boolean;
  onStop: () => void;
  agents: { id: string; name: string; avatar?: string }[];
  agentId: string;
  onAgent: (id: string) => void;
  model: string;
  onModel: (v: string) => void;
  files: File[];
  onFiles: (f: File[]) => void;
  compact?: boolean;
  attachmentsSupported?: boolean;
  models: string[];
  mode: "demo" | "remote";
  agentMode?: boolean;
  onAgentMode?: (value: boolean) => void;
  agentTools?: string[];
  hero?: boolean;
  agentPicker?: boolean;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const composerId = useId();
  const textarea = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!textarea.current) return;
    textarea.current.style.height = "auto";
    textarea.current.style.height = `${Math.min(textarea.current.scrollHeight, 220)}px`;
  }, [value]);
  const current = agents.find((a) => a.id === agentId);
  return (
    <div
      className={`kd-composer kd-composer-surface ${compact ? "compact" : ""} ${hero ? "hero" : ""}`}
    >
      <label className="kd-interaction-sr" htmlFor={composerId}>
        Message {current?.name ?? "your bot"}
      </label>
      <textarea
        id={composerId}
        ref={textarea}
        aria-describedby={`${composerId}-hint`}
        placeholder={`Message ${current?.name ?? "your bot"}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            !e.shiftKey &&
            (!window.matchMedia("(pointer: coarse)").matches ||
              e.ctrlKey ||
              e.metaKey) &&
            !e.nativeEvent.isComposing &&
            e.nativeEvent.keyCode !== 229
          ) {
            e.preventDefault();
            if (!busy && value.trim()) onSend();
          }
        }}
        rows={hero ? 2 : 1}
      />
      {files.length > 0 && (
        <div className="kd-attachments">
          {files.map((f, i) => (
            <span key={`${f.name}-${i}`}>
              <Paperclip size={12} />
              {f.name}
              <button
                aria-label={`Remove ${f.name}`}
                onClick={() => onFiles(files.filter((_, n) => i !== n))}
              >
                <X size={12} />
              </button>
            </span>
          ))}
          <small>
            {mode === "demo"
              ? "Demo attaches names only; files are not uploaded."
              : "Files will be uploaded to your Core when you send."}
          </small>
        </div>
      )}
      <div className="kd-composer-toolbar">
        <div className="kd-composer-left">
          <input
            type="file"
            multiple
            ref={fileInput}
            hidden
            onChange={(e) => {
              onFiles([...files, ...Array.from(e.target.files || [])]);
              e.target.value = "";
            }}
          />
          {attachmentsSupported && (
            <button
              className="kd-composer-round"
              type="button"
              aria-label="Attach files"
              onClick={() => fileInput.current?.click()}
            >
              <Plus size={17} />
            </button>
          )}
          {onAgentMode && agentTools.length > 0 && (
            <button
              type="button"
              className="kd-agent-toggle"
              aria-pressed={!!agentMode}
              aria-label="Use tools"
              title={
                agentMode
                  ? "Tools on: the bot can search, browse, and act. Risky actions ask first."
                  : "Tools off: plain chat."
              }
              onClick={() => onAgentMode(!agentMode)}
            >
              <span className="kd-agent-toggle-tools" aria-hidden="true">
                {agentTools.some((t) => t.startsWith("web_")) && (
                  <Globe size={14} />
                )}
                {agentTools.includes("shell_run") && (
                  <SquareTerminal size={14} />
                )}
                {!agentTools.some((t) => t.startsWith("web_")) &&
                  !agentTools.includes("shell_run") && <FileText size={14} />}
              </span>
              Tools
            </button>
          )}
        </div>
        <div className="kd-composer-right">
          {agentPicker && (
            <label
              className="kd-select-wrap kd-agent-select"
              htmlFor={`${composerId}-agent`}
            >
              <AgentAvatar size={20} kind={current?.avatar} id={current?.id} />
              <select
                id={`${composerId}-agent`}
                aria-label="Select bot"
                value={agentId}
                onChange={(e) => onAgent(e.target.value)}
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={13} />
            </label>
          )}
          <label
            className="kd-select-wrap model-select"
            htmlFor={`${composerId}-model`}
          >
            <select
              id={`${composerId}-model`}
              aria-label="Select model"
              value={model}
              onChange={(e) => onModel(e.target.value)}
            >
              {!model && <option value="">Choose model</option>}
              {[...new Set([...(model ? [model] : []), ...models])].map((m) => (
                <option key={m} value={m}>
                  {m === "demo" ? "Demo model" : (cliModelLabels[m] ?? m)}
                </option>
              ))}
            </select>
            <ChevronDown size={13} />
          </label>
          <button
            className={`kd-send ${busy ? "is-busy" : ""}`}
            type="button"
            title={busy ? "Stop response" : "Send message"}
            disabled={!busy && !value.trim()}
            aria-label={busy ? "Stop response" : "Send message"}
            onClick={busy ? onStop : onSend}
          >
            {busy ? <Square size={13} /> : <ArrowUp size={18} />}
          </button>
        </div>
      </div>
      <span
        className="kd-interaction-sr"
        id={`${composerId}-hint`}
        role="status"
      >
        {busy
          ? "You can stop this response at any time."
          : "Use Send to send your message. Enter adds a line on touch devices; on desktop, use Shift + Enter for a new line."}
      </span>
    </div>
  );
}
export function SearchDialog({
  onClose,
  items,
  onSelect,
}: {
  onClose: () => void;
  items: { id: string; label: string; type: string }[];
  onSelect: (id: string, type: string) => void;
}) {
  const [q, setQ] = React.useState("");
  const [active, setActive] = React.useState(0);
  const resultsId = useId();
  const resultsRef = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => searchInput.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);
  const matching = items.filter((item) =>
    `${item.label} ${item.type}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const types = [...new Set(matching.map((item) => item.type))];
  const results = types.flatMap((type) =>
    matching.filter((item) => item.type === type),
  );
  const activeIndex = Math.min(active, results.length - 1);
  useEffect(() => {
    resultsRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, q]);
  return (
    <Dialog title="Search your workspace" onClose={onClose}>
      <div className="kd-command-search">
        <div className="kd-search-input">
          <Search size={18} aria-hidden="true" />
          <label className="kd-interaction-sr" htmlFor={`${resultsId}-input`}>
            Search workspace
          </label>
          <input
            id={`${resultsId}-input`}
            ref={searchInput}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={resultsId}
            aria-activedescendant={
              activeIndex >= 0 ? `${resultsId}-${activeIndex}` : undefined
            }
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229)
                return;
              if (
                results.length &&
                (e.key === "ArrowDown" || e.key === "ArrowUp")
              ) {
                e.preventDefault();
                setActive(
                  (activeIndex +
                    (e.key === "ArrowDown" ? 1 : -1) +
                    results.length) %
                    results.length,
                );
              }
              if (e.key === "Enter" && activeIndex >= 0) {
                e.preventDefault();
                const item = results[activeIndex];
                onSelect(item.id, item.type);
              }
            }}
            placeholder="Find a conversation, bot or page…"
          />
          {q && (
            <button
              className="kd-icon-btn"
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQ("");
                setActive(0);
                document.getElementById(`${resultsId}-input`)?.focus();
              }}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="kd-command-summary">
          {q.trim()
            ? `${results.length} ${results.length === 1 ? "result" : "results"}`
            : "Go to a page or pick up your work"}
        </div>
        <div
          className="kd-search-results"
          id={resultsId}
          ref={resultsRef}
          role="listbox"
          aria-label="Workspace results"
        >
          {types.map((type) => (
            <div key={type} role="group" aria-label={`${type}s`}>
              <div className="kd-command-group" aria-hidden="true">
                {type === "Page" ? "Pages" : `${type}s`}
              </div>
              {results.map(
                (item, index) =>
                  item.type === type && (
                    <div
                      key={`${item.type}-${item.id}`}
                      id={`${resultsId}-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      className="kd-command-result"
                      onPointerMove={() => setActive(index)}
                      onClick={() => onSelect(item.id, item.type)}
                    >
                      <span>{item.label}</span>
                      <small>{item.type}</small>
                    </div>
                  ),
              )}
            </div>
          ))}
        </div>
        {!results.length && (
          <div className="kd-command-empty">
            <Search size={24} aria-hidden="true" />
            <h3>No matches</h3>
            <p>Try another name or search for a page, bot or conversation.</p>
          </div>
        )}
        <div className="kd-command-footer">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> to move
          </span>
          <span>
            <kbd>Enter</kbd> to open
          </span>
          <span>
            <kbd>Esc</kbd> to close
          </span>
        </div>
      </div>
    </Dialog>
  );
}
