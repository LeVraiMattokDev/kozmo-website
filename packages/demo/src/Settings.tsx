"use client";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import {
  ArrowRight,
  X,
  Check,
  ChevronRight,
  HardDrive,
  KeyRound,
  Laptop,
  LoaderCircle,
  Server,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { Logo } from "@kozmo/ui";
import { HttpAdapter, validateBackendUrl } from "@kozmo/api-client";
import type { Provider, ProviderKind } from "@kozmo/types";
import { Dialog } from "./components";
import { SubscriptionSettings } from "./SubscriptionSettings";
import type { WorkspaceState } from "./useWorkspace";
const sections = [
  "General",
  "Appearance",
  "Backend connection",
  "Subscriptions",
  "AI providers",
  "Models",
  "Bot defaults",
  "Security",
  "Storage",
  "About Kozmo",
];
export function ConnectionForm({
  s,
  onConnected,
}: {
  s: WorkspaceState;
  onConnected?: () => void;
}) {
  const [url, setUrl] = useState("http://127.0.0.1:8080");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [local, setLocal] = useState(true);
  if (s.adapter?.mode === "demo")
    return (
      <p className="kd-settings-note">
        Core connections are available in the desktop app. This website only
        plays scripted responses and never connects to a backend.
      </p>
    );
  return (
    <div className="kd-connection-form">
      <div className="kd-connection-choices">
        <button
          className={local ? "active" : ""}
          aria-pressed={local}
          onClick={() => {
            setLocal(true);
            setUrl("http://127.0.0.1:8080");
            setMessage("");
          }}
        >
          <Laptop size={22} />
          <strong>On this computer</strong>
        </button>
        <button
          className={!local ? "active" : ""}
          aria-pressed={!local}
          onClick={() => {
            setLocal(false);
            setUrl("https://");
            setMessage("");
          }}
        >
          <Server size={22} />
          <strong>On your server</strong>
        </button>
      </div>
      {local && (
        <details className="kd-core-help">
          <summary>Starting Core from source</summary>
          <p>
            Run <code>npm run dev:core</code> from the Kozmo source. Use the
            printed address and paste the contents of its private{" "}
            <code>session-token</code> file below.
          </p>
        </details>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage("");
          try {
            validateBackendUrl(url);
            await s.connect(url, token);
            setToken("");
            setOk(true);
            setMessage("Connected. Core API is compatible.");
            onConnected?.();
          } catch (error) {
            setOk(false);
            setMessage(
              error instanceof Error
                ? error.message
                : "Could not reach the backend.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="kd-field">
          Core URL
          <input
            type="url"
            required
            value={url}
            spellCheck={false}
            onChange={(e) => {
              setUrl(e.target.value);
              setMessage("");
            }}
            placeholder="https://core.example.com"
          />
        </label>
        <label className="kd-field">
          Access token
          <input
            type="password"
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Stored in memory for this session only"
          />
        </label>
        <p className="kd-settings-note">
          <ShieldCheck size={14} /> Remote connections require HTTPS.
          Credentials are never saved in browser storage.
        </p>
        {message && (
          <div
            role="status"
            className={`kd-form-status ${ok ? "success" : "error"}`}
          >
            {message}
          </div>
        )}
        <div className="kd-dialog-actions">
          <button
            type="button"
            className="kd-button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setMessage("");
              const client: HttpAdapter | null = (() => {
                try {
                  return new HttpAdapter({ baseUrl: url, token });
                } catch (error) {
                  setMessage(
                    error instanceof Error ? error.message : "Invalid URL",
                  );
                  return null;
                }
              })();
              if (!client) {
                setBusy(false);
                return;
              }
              try {
                const status = await client.status();
                setOk(true);
                setMessage(
                  `${status.name} ${status.version} · API v${status.apiVersion} is compatible.`,
                );
              } catch (error) {
                setOk(false);
                setMessage(
                  error instanceof Error ? error.message : "Connection failed",
                );
              } finally {
                client.disconnect();
                setBusy(false);
              }
            }}
          >
            Test connection
          </button>
          <button className="kd-button primary" disabled={busy}>
            {busy ? (
              <LoaderCircle className="kd-spin" size={15} />
            ) : (
              <ArrowRight size={15} />
            )}
            Connect to Core
          </button>
        </div>
      </form>
    </div>
  );
}
export function Settings({
  s,
  initialSection = "General",
}: {
  s: WorkspaceState;
  initialSection?: string;
}) {
  const [section, setSection] = useState(() => {
    const requested =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("section")
        : null;
    return requested && sections.includes(requested)
      ? requested
      : initialSection;
  });
  const changeSection = (next: string) => {
    setSection(next);
    if (s.adapter?.mode !== "demo") return;
    const url = new URL(window.location.href);
    url.searchParams.set("section", next);
    if (url.href !== window.location.href)
      window.history.pushState(window.history.state, "", url);
  };
  useEffect(() => {
    const restore = () => {
      const next = new URLSearchParams(window.location.search).get("section");
      setSection(next && sections.includes(next) ? next : "General");
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const [provider, setProvider] = useState<Provider | null>(null);
  const [key, setKey] = useState("");
  const [providerUrl, setProviderUrl] = useState("");
  const [providerModels, setProviderModels] = useState("");
  const [providerError, setProviderError] = useState("");
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    name: "Personal workspace",
    compact: false,
    reduceMotion: false,
    theme: "dark",
    defaultAgent: "",
    remember: true,
  });
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("kozmo:preferences");
      if (saved)
        setSettings((current) => ({ ...current, ...JSON.parse(saved) }));
    } catch {}
  }, []);
  const update = (next: typeof settings) => {
    setSettings(next);
    try {
      localStorage.setItem("kozmo:preferences", JSON.stringify(next));
      window.dispatchEvent(new Event("kozmo:preferences"));
    } catch {
      s.setError("Preferences could not be saved in this browser.");
    }
    const app = document.querySelector(".kozmo-workspace");
    app?.classList.toggle("kd-compact", next.compact);
    app?.classList.toggle("kd-reduced-motion", next.reduceMotion);
  };
  const showProvider = (p: Provider) => {
    setProvider(p);
    setKey("");
    setProviderError("");
    setProviderUrl(p.baseUrl || "");
    setProviderModels(
      p.models
        .map((model) =>
          model.startsWith(`${p.id}/`) ? model.slice(p.id.length + 1) : model,
        )
        .join("\n"),
    );
  };
  const providerId = (kind: ProviderKind) => {
    let candidate: string = kind;
    let suffix = 2;
    while (s.data.providers.some((item) => item.id === candidate))
      candidate = `${kind}-${suffix++}`;
    return candidate;
  };
  const providerKinds: { id: ProviderKind; name: string }[] = [
    { id: "openai", name: "OpenAI" },
    { id: "anthropic", name: "Anthropic" },
    { id: "google", name: "Google" },
    { id: "ollama", name: "Ollama" },
    { id: "compatible", name: "OpenAI-compatible" },
  ];
  return (
    <div className="kd-settings">
      <aside className="kd-settings-nav">
        <h1>Settings</h1>
        <label className="kd-settings-mobile-section">
          Settings section
          <select
            value={section}
            onChange={(event) => changeSection(event.target.value)}
          >
            {sections.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        {sections.map((item) => (
          <button
            className={section === item ? "active" : ""}
            key={item}
            aria-current={section === item ? "page" : undefined}
            onClick={() => changeSection(item)}
          >
            {item}
            <ChevronRight size={13} />
          </button>
        ))}
      </aside>
      <div className="kd-settings-content">
        <div className="kd-settings-title">
          <h2>{section}</h2>
          <p>
            {section === "Backend connection"
              ? "Manage the service this workspace connects to."
              : section === "Subscriptions"
                ? "Connect accounts through the official CLIs."
                : section === "AI providers"
                  ? "Configure API providers on your backend."
                  : "Change your workspace settings."}
          </p>
        </div>
        {section === "General" && (
          <>
            <label className="kd-field">
              Workspace name
              <input
                value={settings.name}
                onChange={(e) => update({ ...settings, name: e.target.value })}
              />
            </label>
            <div className="kd-settings-row">
              <div>
                <strong>Welcome tour</strong>
                <p>Revisit the first steps and connection choices.</p>
              </div>
              <button
                className="kd-button"
                onClick={() => s.setOnboarding(true)}
              >
                Open onboarding
              </button>
            </div>
            <div className="kd-settings-row">
              <div>
                <strong>Desktop keyboard shortcuts</strong>
                <p>
                  New conversation <kbd>Ctrl / ⌘ N</kbd>
                  <br />
                  Search workspace <kbd>Ctrl / ⌘ K</kbd>
                  <br />
                  Send message <kbd>Enter</kbd>
                  <br />
                  New line <kbd>Shift Enter</kbd>
                </p>
              </div>
            </div>
          </>
        )}
        {section === "Appearance" && (
          <>
            <div
              className="kd-theme-options"
              role="group"
              aria-label="Color theme"
            >
              {["system", "light", "dark"].map((theme) => (
                <button
                  key={theme}
                  className="kd-button"
                  aria-pressed={settings.theme === theme}
                  onClick={() => update({ ...settings, theme })}
                >
                  {theme === "system"
                    ? "System"
                    : theme === "light"
                      ? "Light"
                      : "Dark"}
                </button>
              ))}
            </div>
            <p className="kd-settings-note">
              System follows your computer’s appearance.
            </p>
            <div className="kd-settings-row">
              <div>
                <strong>Compact density</strong>
                <p>Keep lists and navigation a little closer.</p>
              </div>
              <label className="kd-switch-target">
                <input
                  type="checkbox"
                  aria-label="Compact density"
                  checked={settings.compact}
                  onChange={(e) =>
                    update({ ...settings, compact: e.target.checked })
                  }
                />
              </label>
            </div>
            <div className="kd-settings-row">
              <div>
                <strong>Reduce motion</strong>
                <p>Limit animation in the workspace.</p>
              </div>
              <label className="kd-switch-target">
                <input
                  type="checkbox"
                  aria-label="Reduce motion"
                  checked={settings.reduceMotion}
                  onChange={(e) =>
                    update({ ...settings, reduceMotion: e.target.checked })
                  }
                />
              </label>
            </div>
          </>
        )}
        {section === "Backend connection" && (
          <>
            <div className="kd-connection-status">
              <span className="kd-status-dot" />
              <strong>
                {s.adapter?.mode === "demo"
                  ? "Demo workspace"
                  : s.connectionState === "online"
                    ? "Connected to Kozmo Core"
                    : s.connectionState === "connecting"
                      ? "Connecting…"
                      : s.connectionState === "reconnecting"
                        ? "Reconnecting…"
                        : "Core is offline"}
              </strong>
              {s.adapter?.mode === "remote" && (
                <button className="kd-text-btn" onClick={s.disconnect}>
                  Disconnect
                </button>
              )}
            </div>
            {(s.adapter?.mode === "remote" || s.nativeConnection) &&
              s.connectionState !== "online" && (
                <button
                  className="kd-button"
                  onClick={() => void s.retryConnection()}
                >
                  Retry {s.nativeConnection ? "local Core" : "connection"}
                </button>
              )}
            <ConnectionForm s={s} />
          </>
        )}
        {section === "Subscriptions" && (
          <SubscriptionSettings
            s={s}
            onConnect={() => changeSection("Backend connection")}
          />
        )}
        {section === "AI providers" && (
          <>
            <p className="kd-settings-note">
              Provider credentials are sent only to your connected Core. Demo
              mode does not accept API keys.
            </p>
            <button
              className="kd-button primary"
              onClick={() =>
                showProvider({
                  id: providerId("openai"),
                  name: "OpenAI",
                  kind: "openai",
                  configured: false,
                  models: [],
                  source: "api",
                })
              }
            >
              Add provider
            </button>
            {!s.data.providers.some((p) => p.source !== "subscription") && (
              <p className="kd-settings-note">
                Add an API provider or a local Ollama connection to choose its
                models in your bots.
              </p>
            )}
            {s.data.providers
              .filter((p) => p.source !== "subscription")
              .map((p) => (
                <div className="kd-provider-row" key={p.id}>
                  <span className="kd-provider-monogram">{p.name[0]}</span>
                  <div>
                    <strong>{p.name}</strong>
                    <small>
                      {p.configured ? "Configured" : "Not configured"}
                    </small>
                  </div>
                  <button className="kd-button" onClick={() => showProvider(p)}>
                    Configure
                  </button>
                  {p.configured && s.adapter?.testProvider && (
                    <button
                      className="kd-button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        try {
                          const result = await s.adapter!.testProvider!(p.id);
                          if (result.ok) s.setNotice(result.message);
                          else s.setError(result.message);
                        } catch (error) {
                          s.setError(
                            error instanceof Error
                              ? error.message
                              : "Provider test failed.",
                          );
                        } finally {
                          setSaving(false);
                        }
                      }}
                    >
                      Test
                    </button>
                  )}
                  {p.configured && s.adapter?.discoverModels && (
                    <button
                      className="kd-button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        try {
                          const models = await s.adapter!.discoverModels!(p.id);
                          if (!models.length)
                            throw new Error(
                              "This provider returned no models. Your saved models have been kept.",
                            );
                          await s.adapter!.configureProvider(p.id, {
                            kind: p.kind,
                            baseUrl: p.baseUrl,
                            models,
                          });
                          await s.refresh();
                          s.setNotice(`${models.length} models saved`);
                        } catch (error) {
                          s.setError(
                            error instanceof Error
                              ? error.message
                              : "Could not discover models.",
                          );
                        } finally {
                          setSaving(false);
                        }
                      }}
                    >
                      Refresh models
                    </button>
                  )}
                </div>
              ))}
            <button
              className="kd-text-btn"
              onClick={() => changeSection("Subscriptions")}
            >
              Use an existing Codex, Claude Code, or Gemini account
            </button>
          </>
        )}
        {section === "Models" && (
          <>
            <label className="kd-field">
              Conversation model
              <input
                value={s.model}
                onChange={(e) => s.setModel(e.target.value)}
                placeholder="Model ID from your backend"
              />
            </label>
            <p className="kd-settings-note">
              Use the exact model ID configured on Core. Demo mode supports only
              “demo”.
            </p>
            {s.data.providers.map((p) => (
              <div className="kd-settings-row" key={p.id}>
                <div>
                  <strong>{p.name}</strong>
                  <p>
                    {p.models.length
                      ? p.models.join(", ")
                      : "Connect this provider to discover models."}
                  </p>
                </div>
              </div>
            ))}
          </>
        )}
        {section === "Bot defaults" && (
          <>
            <label className="kd-field">
              Default bot
              <select
                value={settings.defaultAgent || s.agentId}
                onChange={(e) => {
                  update({ ...settings, defaultAgent: e.target.value });
                  s.setAgentId(e.target.value);
                }}
              >
                {s.data.agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="kd-settings-row">
              <div>
                <strong>Tool approval</strong>
                <p>
                  New bots ask before sensitive actions. Customize permissions
                  in each bot’s editor.
                </p>
              </div>
              <ShieldCheck size={20} />
            </div>
            <button className="kd-button" onClick={() => s.setView("Agents")}>
              Manage bots
            </button>
          </>
        )}
        {section === "Security" && (
          <>
            <div className="kd-security-emblem">
              <ShieldCheck size={34} />
            </div>
            <h3>Clear boundaries. Explicit permission.</h3>
            <p className="kd-settings-note">
              Kozmo Desktop does not execute privileged commands. Tool execution
              belongs to Core, which must enforce permissions and request
              approvals.
            </p>
            <div className="kd-settings-row">
              <div>
                <strong>Session credentials</strong>
                <p>
                  Access tokens stay in memory and are cleared on disconnect or
                  reload.
                </p>
              </div>
              <Check size={18} />
            </div>
            <div className="kd-settings-row">
              <div>
                <strong>Remote transport</strong>
                <p>HTTPS is required for non-loopback backends.</p>
              </div>
              <Check size={18} />
            </div>
            <button className="kd-button" onClick={() => s.setView("Tools")}>
              Review tool permissions
            </button>
          </>
        )}
        {section === "Storage" && (
          <>
            <div className="kd-settings-row">
              <div>
                <strong>
                  {s.capabilities.includes("ephemeral-storage")
                    ? "Temporary local workspace"
                    : s.adapter?.mode === "remote"
                      ? "Saved on your Core"
                      : "Demo workspace data"}
                </strong>
                <p>
                  {s.capabilities.includes("ephemeral-storage")
                    ? "These records are held in memory and disappear when the local service stops."
                    : s.adapter?.mode === "remote"
                      ? "Your bots, conversations, memory, and tasks are stored by the connected service."
                      : "Sample conversations, bot configurations, projects, drafts, and notes are saved in this browser."}
                </p>
              </div>
              <HardDrive size={22} />
            </div>
            <p className="kd-settings-note">
              {s.adapter?.mode === "demo"
                ? "Demo data is not encrypted. Keep sensitive information out of the demo."
                : "Your connected Core manages storage. Disconnecting this app keeps its saved records."}
            </p>
            {s.adapter?.mode === "demo" && (
              <button
                className="kd-button danger"
                disabled={s.busy}
                onClick={() => setConfirmReset(true)}
              >
                Reset demo workspace
              </button>
            )}
          </>
        )}
        {section === "About Kozmo" && (
          <div className="kd-about">
            <Logo size={54} wordmark={false} />
            <h3>Kozmo</h3>
            <p>Your AI, your universe.</p>
            <span>Developer preview · 0.1.0</span>
            <p>
              A self-hostable workspace for personal AI bots.
              <br />
              Built with React, TypeScript, and Tauri.
            </p>
            <p className="kd-settings-note">
              The local service supports text conversations with official CLIs.
              Signed desktop releases are not available yet.
            </p>
          </div>
        )}
      </div>
      {provider && (
        <Dialog
          title={
            provider.configured
              ? `Configure ${provider.name}`
              : "Add an AI provider"
          }
          onClose={() => {
            setProvider(null);
            setKey("");
          }}
        >
          {s.adapter?.mode !== "remote" ? (
            <>
              <div className="kd-info-banner">
                <KeyRound size={18} />
                <span>
                  Connect a backend before adding provider credentials.
                </span>
              </div>
              <p className="kd-muted">
                Your Core server stores and uses provider credentials. The
                desktop sends them over the authenticated connection and does
                not retain them.
              </p>
              <div className="kd-dialog-actions">
                <button
                  className="kd-button primary"
                  onClick={() => {
                    setProvider(null);
                    changeSection("Backend connection");
                  }}
                >
                  Connect a backend
                </button>
              </div>
            </>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                setProviderError("");
                try {
                  const models = [
                    ...new Set(
                      providerModels
                        .split(/[,\n]/)
                        .map((model) => model.trim())
                        .filter(Boolean),
                    ),
                  ];
                  if (!models.length)
                    throw new Error("Add at least one model ID.");
                  if (
                    !provider.configured &&
                    s.data.providers.some((item) => item.id === provider.id)
                  )
                    throw new Error(
                      "This provider ID is already in use. Choose a different ID.",
                    );
                  await s.adapter?.configureProvider(provider.id, {
                    kind: provider.kind,
                    baseUrl: providerUrl || undefined,
                    apiKey: key || undefined,
                    models,
                  });
                  setKey("");
                  setProvider(null);
                  await s.refresh();
                  s.setNotice("Provider configured");
                } catch (error) {
                  setProviderError(
                    error instanceof Error
                      ? error.message
                      : "Could not configure provider",
                  );
                } finally {
                  setSaving(false);
                }
              }}
            >
              <label className="kd-field">
                Provider type
                <select
                  value={provider.kind}
                  disabled={provider.configured}
                  onChange={(e) => {
                    const kind = e.target.value as ProviderKind;
                    setProvider({
                      ...provider,
                      kind,
                      id: providerId(kind),
                      name: providerKinds.find((item) => item.id === kind)!
                        .name,
                    });
                    setProviderUrl(
                      kind === "ollama" ? "http://127.0.0.1:11434" : "",
                    );
                    setKey("");
                  }}
                >
                  {providerKinds.map((kind) => (
                    <option key={kind.id} value={kind.id}>
                      {kind.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="kd-field">
                Provider ID
                <input
                  required
                  pattern="[a-zA-Z0-9_-]+"
                  maxLength={80}
                  disabled={provider.configured}
                  value={provider.id}
                  onChange={(e) =>
                    setProvider({ ...provider, id: e.target.value })
                  }
                />
                <small>
                  Used in model names. Letters, numbers, hyphens, and
                  underscores.
                </small>
              </label>
              {provider.kind !== "ollama" && (
                <label className="kd-field">
                  API key
                  <input
                    type="password"
                    autoComplete="off"
                    required={!provider.configured}
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                  />
                </label>
              )}
              <label className="kd-field">
                Base URL{" "}
                {provider.kind === "compatible" || provider.kind === "ollama"
                  ? ""
                  : "(optional)"}
                <input
                  type="url"
                  value={providerUrl}
                  onChange={(e) => setProviderUrl(e.target.value)}
                  required={
                    provider.kind === "compatible" || provider.kind === "ollama"
                  }
                />
              </label>
              <label className="kd-field">
                Model IDs
                <textarea
                  required
                  rows={3}
                  value={providerModels}
                  onChange={(e) => setProviderModels(e.target.value)}
                  placeholder="One model ID per line, or separated by commas"
                />
                <small>
                  Use the exact IDs from your provider. After saving, Refresh
                  models can retrieve its catalog.
                </small>
              </label>
              {providerError && (
                <p role="alert" className="kd-error-text">
                  {providerError}
                </p>
              )}
              <div className="kd-dialog-actions">
                <button className="kd-button primary" disabled={saving}>
                  Save to Core
                </button>
              </div>
            </form>
          )}
        </Dialog>
      )}
      {confirmReset && (
        <Dialog
          title="Reset the demo workspace?"
          onClose={() => setConfirmReset(false)}
        >
          <p className="kd-muted">
            This removes local demo conversations, bots, projects, memories, and
            automation drafts. Your connected backend is unaffected.
          </p>
          <div className="kd-dialog-actions">
            <button
              className="kd-button"
              onClick={() => setConfirmReset(false)}
            >
              Keep my data
            </button>
            <button
              className="kd-button danger"
              onClick={() => {
                if (s.resetDemo()) setConfirmReset(false);
              }}
            >
              Reset demo
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
export function Onboarding({ s }: { s: WorkspaceState }) {
  const [step, setStep] = useState(0);
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  useEffect(() => {
    const heading = ref.current?.querySelector("h1");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
  }, [step]);
  return (
    <dialog
      ref={ref}
      className="kd-onboarding"
      aria-label="Welcome to Kozmo"
      onCancel={(e) => {
        e.preventDefault();
        e.currentTarget.close();
        s.finishOnboarding();
      }}
    >
      <div className="kd-onboarding-brand">
        <Logo size={28} wordmark={false} />
        <strong>kozmo</strong>
        <span>First things first</span>
        <button
          className="kd-icon-btn"
          aria-label="Close welcome tour"
          onClick={s.finishOnboarding}
        >
          <X size={18} />
        </button>
      </div>
      <div className="kd-onboarding-content">
        {step === 0 ? (
          <>
            <div className="kd-onboarding-orbit">
              <Logo size={76} wordmark={false} />
            </div>
            <h1>
              Use your AI accounts
              <br />
              in one workspace.
            </h1>
            <p>
              Create bots with their own instructions and group related
              conversations into projects.
            </p>
            <button className="kd-button primary" onClick={() => setStep(1)}>
              Set up a connection <ArrowRight size={16} />
            </button>
            <button
              className="kd-text-btn"
              onClick={() => {
                s.useDemo();
                s.finishOnboarding();
              }}
            >
              Explore the demo first
            </button>
          </>
        ) : step === 1 ? (
          <>
            <span className="kd-step-label">Your connection</span>
            <h1>Connect a service.</h1>
            <p>
              Use the local service or enter the address of your own backend.
            </p>
            <ConnectionForm s={s} onConnected={() => setStep(2)} />
            <button
              className="kd-text-btn"
              onClick={() => {
                s.useDemo();
                setStep(2);
              }}
            >
              Continue with the demo
            </button>
          </>
        ) : step === 2 ? (
          <>
            <span className="kd-step-label">Your intelligence</span>
            <h1>Bring your AI accounts.</h1>
            <p>
              Connect the official Codex, Claude Code, or Gemini CLI through the
              local service to use your existing account. API providers remain
              available through a compatible backend.
            </p>
            <div className="kd-onboarding-providers">
              {["Codex", "Claude Code", "Gemini CLI"].map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
            <div className="kd-info-banner">
              <ShieldCheck size={18} />
              <span>
                {s.adapter?.mode === "demo"
                  ? "You’re exploring a demo. No API keys are needed."
                  : "Your backend stores provider credentials. The desktop does not."}
              </span>
            </div>
            <button className="kd-button primary" onClick={() => setStep(3)}>
              Continue <ArrowRight size={16} />
            </button>
          </>
        ) : (
          <>
            <div className="kd-onboarding-orbit">
              <Check size={58} />
            </div>
            <h1>Your workspace is ready.</h1>
            <p>
              {s.adapter?.mode === "demo"
                ? "Try a conversation or create a bot. The demo uses sample responses."
                : "Your Core is connected. Start a conversation with a connected account, or add one in Settings."}
            </p>
            <button className="kd-button primary" onClick={s.finishOnboarding}>
              Enter your workspace <ArrowRight size={16} />
            </button>
          </>
        )}
        {step > 0 && (
          <button
            className="kd-onboarding-back kd-text-btn"
            onClick={() => setStep(step - 1)}
          >
            <ArrowLeft size={13} />
            Back
          </button>
        )}
      </div>
      <div className="kd-onboarding-progress">
        {[0, 1, 2, 3].map((i) => (
          <span className={step >= i ? "active" : ""} key={i} />
        ))}
      </div>
    </dialog>
  );
}
