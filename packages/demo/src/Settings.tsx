"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronRight, HardDrive, ShieldCheck } from "lucide-react";
import { Logo } from "@kozmo/ui";
import type { WorkspaceState } from "./useWorkspace";
import { SurfaceDialog } from "./SurfaceDialog";
import { ModelsProviders } from "./ModelsProviders";

const sections = [
  "General",
  "Appearance & accessibility",
  "Models & providers",
  "Tools & approvals",
  "Data & storage",
  "About & diagnostics",
];
const aliases: Record<string, string> = {
  Appearance: "Appearance & accessibility",
  "Backend connection": "Connection",
  Subscriptions: "Models & providers",
  "AI providers": "Models & providers",
  Models: "Models & providers",
  "Bot defaults": "General",
  Security: "Tools & approvals",
  Storage: "Data & storage",
  "About Kozmo": "About & diagnostics",
};
const normalize = (section: string) =>
  sections.includes(section) ? section : aliases[section] || "General";
export function ConnectionForm({
  s: _s,
  onConnected: _onConnected,
}: {
  s: WorkspaceState;
  onConnected?: () => void;
}) {
  return (
    <p className="kd-settings-note">
      Core connections are available in the desktop app. This website only plays
      scripted responses and never connects to a backend.
    </p>
  );
}
export function Settings({
  s,
  initialSection = "General",
}: {
  s: WorkspaceState;
  initialSection?: string;
}) {
  const [section, setSection] = useState(normalize(initialSection));
  const [query, setQuery] = useState("");
  const [preferences, setPreferences] = useState({
    name: "Personal workspace",
    theme: "system",
    compact: false,
    reduceMotion: false,
    defaultAgent: "",
  });
  const [confirmReset, setConfirmReset] = useState(false);
  const [saved, setSaved] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    try {
      setPreferences((current) => ({
        ...current,
        ...JSON.parse(localStorage.getItem("kozmo:preferences") || "{}"),
      }));
    } catch {
      /* Use defaults. */
    }
  }, []);
  useLayoutEffect(() => {
    setSection(normalize(initialSection));
  }, [initialSection]);
  useEffect(() => {
    const open = (event: Event) => {
      setSection(
        normalize((event as CustomEvent<{ section: string }>).detail.section),
      );
    };
    window.addEventListener("kozmo:settings", open);
    return () => window.removeEventListener("kozmo:settings", open);
  }, []);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [section]);
  const update = (next: typeof preferences) => {
    setPreferences(next);
    try {
      localStorage.setItem("kozmo:preferences", JSON.stringify(next));
      window.dispatchEvent(new Event("kozmo:preferences"));
      setSaved("Saved");
    } catch {
      setSaved("Couldn't save these preferences.");
    }
  };
  const finish = () => {
    s.finishOnboarding();
    s.finishSetup();
    if (!window.matchMedia("(pointer: coarse)").matches)
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLTextAreaElement>(".kd-composer textarea")
          ?.focus(),
      );
  };
  const labels: Record<string, string> = {
    "Models & providers":
      "Explore the scripted Demo model. No account or API key is needed.",
    Connection: "Connect to the Core that runs your workspace.",
    "Appearance & accessibility": "Make this window comfortable to use.",
    "Tools & approvals": "Inspect workspace policies and bot permissions.",
    "Data & storage": "Know where your workspace is saved.",
    "About & diagnostics": "App details and safe connection diagnostics.",
    General: "Preferences for this app.",
  };
  const searchable = sections.filter((item) =>
    `${item} ${item === "Models & providers" ? "subscription account CLI API key Ollama model" : item === "Connection" ? "backend server host token local remote" : ""}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <div className="kd-settings">
      <aside className="kd-settings-nav">
        <h1>Settings</h1>
        <label className="kd-settings-section-select">
          <span>Settings</span>
          <select
            aria-label="Settings section"
            value={section}
            onChange={(event) => s.openSettings(event.target.value)}
          >
            {sections.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <input
          className="kd-settings-search"
          type="search"
          aria-label="Search settings"
          value={query}
          placeholder="Search settings…"
          onChange={(event) => setQuery(event.target.value)}
        />
        {searchable.map((item) => (
          <button
            key={item}
            className={item === section ? "active" : ""}
            aria-current={item === section ? "page" : undefined}
            onClick={() => s.openSettings(item)}
          >
            {item}
            <ChevronRight size={13} />
          </button>
        ))}
        {!searchable.length && <p>No settings match.</p>}
      </aside>
      <div className="kd-settings-content">
        <div className="kd-settings-title">
          <h2 ref={heading} tabIndex={-1}>
            {section}
          </h2>
          <p>{labels[section]}</p>
        </div>
        {section === "Models & providers" && (
          <ModelsProviders
            s={s}
            onConnect={() => s.openSettings("Connection")}
            onDone={finish}
          />
        )}
        {section === "General" && (
          <>
            <label className="kd-field">
              Workspace display name
              <input
                value={preferences.name}
                onChange={(event) =>
                  update({ ...preferences, name: event.target.value })
                }
              />
            </label>
            <label className="kd-field">
              Default bot
              <select
                value={preferences.defaultAgent || s.agentId}
                onChange={(event) =>
                  update({ ...preferences, defaultAgent: event.target.value })
                }
              >
                {s.data.agents
                  .filter((agent) => !agent.archived)
                  .map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
              </select>
            </label>
            <div className="kd-settings-row">
              <div>
                <strong>Demo model</strong>
                <p>
                  Explore the scripted model and choose a workspace default.
                </p>
              </div>
              <button
                className="kd-button"
                onClick={() => s.openSettings("Models & providers")}
              >
                Model settings
              </button>
            </div>
            <div className="kd-settings-row">
              <div>
                <strong>Desktop keyboard shortcuts</strong>
                <p>
                  New chat <kbd>Ctrl / ⌘ N</kbd>
                  <br />
                  Search <kbd>Ctrl / ⌘ K</kbd>
                  <br />
                  Save bot setup <kbd>Ctrl / ⌘ S</kbd>
                  <br />
                  Send <kbd>Enter</kbd> · New line <kbd>Shift Enter</kbd> on
                  desktop. Use Send on touch devices.
                </p>
              </div>
            </div>
          </>
        )}
        {section === "Appearance & accessibility" && (
          <>
            <fieldset className="kd-theme-settings">
              <legend>Color theme</legend>
              {["system", "light", "dark"].map((theme) => (
                <label className="kd-check" key={theme}>
                  <input
                    type="radio"
                    name="theme"
                    checked={preferences.theme === theme}
                    onChange={() => update({ ...preferences, theme })}
                  />
                  {theme === "system"
                    ? "System"
                    : theme === "light"
                      ? "Light"
                      : "Dark"}
                </label>
              ))}
            </fieldset>
            <p className="kd-settings-note">
              System follows your computer's appearance.
            </p>
            {(
              [
                [
                  "compact",
                  "Compact density",
                  "Keep lists and navigation closer.",
                ],
                [
                  "reduceMotion",
                  "Reduce motion",
                  "Limit animation in the workspace.",
                ],
              ] as const
            ).map(([key, label, description]) => (
              <label className="kd-settings-row" key={key}>
                <span>
                  <strong>{label}</strong>
                  <span className="kd-settings-note">{description}</span>
                </span>
                <input
                  type="checkbox"
                  checked={preferences[key]}
                  onChange={(event) =>
                    update({ ...preferences, [key]: event.target.checked })
                  }
                />
              </label>
            ))}
          </>
        )}
        {section === "Tools & approvals" && (
          <>
            <ShieldCheck size={28} />
            <h3>Workspace policies apply to every bot.</h3>
            <p className="kd-settings-note">
              Bots can add approval requirements, and delegated work also
              follows its parent's restrictions. New memory saves always ask.
              Bot grants and the chat Tools switch are separate.
            </p>
            <div className="kd-settings-row">
              <div>
                <strong>Workspace tool policies</strong>
                <p>Review allowed, ask-first, and blocked tools.</p>
              </div>
              <button
                type="button"
                className="kd-button"
                onClick={() => s.setView("Tools")}
              >
                Review policies
              </button>
            </div>
            <div className="kd-settings-row">
              <div>
                <strong>Bot setup</strong>
                <p>Choose grants and approval behavior for each bot.</p>
              </div>
              <button
                type="button"
                className="kd-button"
                onClick={() => s.setView("Agents")}
              >
                Manage bots
              </button>
            </div>
          </>
        )}
        {section === "Data & storage" && (
          <>
            <div className="kd-settings-row">
              <div>
                <h3>
                  {s.adapter?.mode === "demo"
                    ? "Sample data in this browser"
                    : s.capabilities.includes("ephemeral-storage")
                      ? "Temporary workspace on Core"
                      : "Saved on the connected Core"}
                </h3>
                <p>
                  Demo bots, chats, memory, and tasks stay in this browser when
                  local storage is available. No data is sent to Core or a model
                  provider.
                </p>
              </div>
              <HardDrive size={24} />
            </div>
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
        {section === "About & diagnostics" && (
          <>
            <div className="kd-about">
              <Logo size={48} wordmark={false} />
              <h3>Kozmo</h3>
              <p>Scripted browser demo · App 0.1.0</p>
              <p>A self-hostable workspace for persistent AI bots.</p>
            </div>
            <button
              type="button"
              className="kd-button"
              onClick={async () => {
                try {
                  const status = await s.adapter?.status();
                  const diagnostics = JSON.stringify(
                    {
                      appVersion: "0.1.0",
                      coreVersion: status?.version,
                      apiVersion: status?.apiVersion,
                      connection: s.connectionState,
                      capabilities: status?.capabilities,
                      mode: s.adapter?.mode,
                    },
                    null,
                    2,
                  );
                  await navigator.clipboard.writeText(diagnostics);
                  setSaved("Diagnostics copied");
                } catch {
                  setSaved("Couldn't copy diagnostics.");
                }
              }}
            >
              Copy diagnostics
            </button>
          </>
        )}
        {saved && (
          <p className="kd-settings-note" role="status">
            {saved}
          </p>
        )}
      </div>
      {confirmReset && (
        <SurfaceDialog
          title="Reset demo workspace?"
          onClose={() => setConfirmReset(false)}
        >
          <p>
            This clears the sample bots, chats, and memories stored in this
            browser.
          </p>
          <div className="kd-dialog-actions">
            <button
              type="button"
              className="kd-button"
              onClick={() => setConfirmReset(false)}
            >
              Keep workspace
            </button>
            <button
              type="button"
              className="kd-button danger"
              onClick={() => {
                s.resetDemo();
                setConfirmReset(false);
              }}
            >
              Reset demo
            </button>
          </div>
        </SurfaceDialog>
      )}
    </div>
  );
}
export function Onboarding({ s }: { s: WorkspaceState }) {
  return (
    <SurfaceDialog title="Explore the demo" onClose={s.finishOnboarding}>
      <p className="kd-settings-note">
        Kozmo is ready with a scripted Demo model. Try coordinating a project
        with Atlas, Ada and Muse, or review a sample approval. No account,
        model, or live tools are used.
      </p>
      <button
        type="button"
        className="kd-button primary"
        onClick={s.finishOnboarding}
      >
        Open workspace
      </button>
    </SurfaceDialog>
  );
}
