"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Folder,
  Globe,
  History,
  Layers,
  ListChecks,
  MoreHorizontal,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelRightOpen,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { Logo } from "@kozmo/ui";
import {
  Home,
  Chats,
  ConversationActions,
  ConversationHistory,
  conversationSort,
} from "./HomeChat";
import { Agents, Projects, Automations, Memories, Tools } from "./Management";
import { Settings, Onboarding, ConnectionForm } from "./Settings";
import { Tasks } from "./Tasks";
import { BrowserPanel } from "./BrowserPanel";
import { AppearanceContext, AgentAvatar, Dialog } from "./components";
import { useWorkspace } from "./useWorkspace";
import type { View, WorkspaceState } from "./useWorkspace";
import { useWorkspaceMotion } from "./motion";
import { ApprovalCount, ApprovalProvider, ApprovalsInbox } from "./Approvals";
import { CommandMenu } from "./CommandMenu";
import { Toasts } from "./Toasts";
import { RunInspector } from "./RunInspector";
import type { InspectorSelection } from "./RunInspector";
import { BotList } from "./BotList";
const icons = {
  Chats: MessageSquare,
  Agents: Layers,
  Projects: Folder,
  Automations: Zap,
  Memory: BookOpen,
  Tools: Terminal,
  Tasks: ListChecks,
  Approvals: ShieldCheck,
  Settings: SettingsIcon,
};
export function Workspace({
  embedded = false,
  initialView,
}: {
  embedded?: boolean;
  initialView?: string;
}) {
  const state = useWorkspace(embedded, initialView);
  return (
    <ApprovalProvider adapter={state.adapter}>
      <WorkspaceShell state={state} embedded={embedded} />
    </ApprovalProvider>
  );
}
function WorkspaceShell({
  state,
  embedded,
}: {
  state: WorkspaceState;
  embedded: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const motion = useWorkspaceMotion();
  const s = {
    ...state,
    openAgent: (id: string) =>
      motion.transition(() => state.openAgent(id), {
        agentId: id,
        direction: "forward",
      }),
    openChat: (c: Parameters<typeof state.openChat>[0]) =>
      motion.transition(() => state.openChat(c), {
        agentId: c.agentId,
        direction: "forward",
      }),
    newChat: (id?: string, prompt?: string) =>
      motion.transition(() => state.newChat(id, prompt), {
        agentId: id || state.agentId,
        direction: "forward",
      }),
  };
  const [prefs, setPrefs] = useState({
    name: "Personal workspace",
    compact: false,
    reduceMotion: false,
    theme: "system",
  });
  const [modifier, setModifier] = useState("Ctrl");
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("kozmo:sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [settingsSection, setSettingsSection] = useState("General");
  const [mobileNav, setMobileNav] = useState(false);
  const [narrow, setNarrow] = useState(
    () => window.matchMedia("(max-width: 999px)").matches,
  );
  const [browser, setBrowser] = useState(false);
  const [inspector, setInspector] = useState<InspectorSelection | null>(null);
  const [search, setSearch] = useState(false);
  const [history, setHistory] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const navDialog = useRef<HTMLDialogElement>(null);
  const closeSearch = useCallback(() => setSearch(false), []);
  const toggleCollapse = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem("kozmo:sidebar-collapsed", String(!c));
      } catch {}
      return !c;
    });
  };
  const navigate = (view: View, section = "General") => {
    if (view === "Settings") {
      setSettingsSection(section);
      s.openSettings(section);
    } else s.setView(view);
    setMobileNav(false);
  };
  useEffect(() => {
    setModifier(/Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl");
    const media = window.matchMedia("(max-width: 999px)");
    const update = () => {
      setNarrow(media.matches);
      if (!media.matches) setMobileNav(false);
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (narrow && mobileNav) navDialog.current?.showModal();
    else navDialog.current?.close();
    return () => navDialog.current?.close();
  }, [narrow, mobileNav]);
  useEffect(() => {
    const load = () => {
      try {
        const p = JSON.parse(localStorage.getItem("kozmo:preferences") || "{}");
        setPrefs({
          name: p.name || "Personal workspace",
          compact: !!p.compact,
          reduceMotion: !!p.reduceMotion,
          theme: ["light", "dark"].includes(p.theme) ? p.theme : "system",
        });
      } catch {}
    };
    load();
    window.addEventListener("kozmo:preferences", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("kozmo:preferences", load);
      window.removeEventListener("storage", load);
    };
  }, []);
  useEffect(() => {
    const settings = (e: Event) =>
      setSettingsSection(
        (e as CustomEvent<{ section: string }>).detail.section,
      );
    const inspect = (e: Event) => {
      setInspector((e as CustomEvent<InspectorSelection>).detail);
      setBrowser(false);
    };
    const search = () => setSearch(true);
    const help = () => setShortcuts(true);
    window.addEventListener("kozmo:settings", settings);
    window.addEventListener("kozmo:inspect", inspect);
    window.addEventListener("kozmo:search", search);
    window.addEventListener("kozmo:shortcuts", help);
    return () => {
      window.removeEventListener("kozmo:settings", settings);
      window.removeEventListener("kozmo:inspect", inspect);
      window.removeEventListener("kozmo:search", search);
      window.removeEventListener("kozmo:shortcuts", help);
    };
  }, []);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (
        e.isComposing ||
        s.onboarding ||
        document.querySelector("dialog[open]")
      )
        return;
      if (embedded && !rootRef.current?.contains(document.activeElement))
        return;
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        setSearch((x) => !x);
      }
      if (key === "n") {
        e.preventDefault();
        s.newChat(s.agentId);
      }
      if (key === ",") {
        e.preventDefault();
        navigate("Settings");
      }
      if (key === "b") {
        e.preventDefault();
        if (narrow) setMobileNav((v) => !v);
        else toggleCollapse();
      }
      if (key === "." && s.busy) {
        e.preventDefault();
        s.stop();
      }
    };
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [s, narrow, embedded]);
  const current = s.data.conversations.find((c) => c.id === s.conversationId);
  const bot = s.data.agents.find((a) => a.id === s.agentId);
  const chat = ["Home", "Chats"].includes(s.view);
  const activeTasks = s.data.tasks.filter((t) =>
    ["queued", "running", "awaiting_approval"].includes(t.status),
  ).length;
  const conversations = [...s.data.conversations]
    .filter((c) => c.agentId === s.agentId)
    .sort(conversationSort)
    .slice(0, 5);
  // Route restoration runs in an effect; use state actions without an event-only flushSync.
  const routeState = useRef(state);
  routeState.current = state;
  const routeReady = useRef(false);
  const [routing, setRouting] = useState(false);
  useEffect(() => {
    if (!s.loaded || !s.adapter) return;
    const apply = () => {
      setMobileNav(false);
      setSearch(false);
      setHistory(false);
      setBrowser(false);
      setInspector(null);
      const live = routeState.current;
      const params = new URLSearchParams(location.search);
      const legacyView = params.get("view");
      const legacyRoute =
        legacyView === "Chats" && params.get("chat")
          ? `/chat/${params.get("chat")}`
          : legacyView === "Settings"
            ? `/settings/${params.get("section") || "General"}`
            : legacyView === "Home" || legacyView === "Chats"
              ? `/bot/${params.get("agent") || "kozmo"}`
              : legacyView
                ? `/${legacyView.toLowerCase()}`
                : "";
      const parts = (location.hash || legacyRoute)
        .replace(/^#?\/?/, "")
        .split("/");
      const [page, id] = parts;
      if (page === "chat" && id) {
        const c = live.data.conversations.find((c) => c.id === id);
        if (c) live.openChat(c);
      } else if (page === "bot" && id) live.openAgent(id);
      else if (page === "tasks") live.setView("Tasks");
      else if (page === "approvals") live.setView("Approvals");
      else if (page === "settings") {
        setSettingsSection(decodeURIComponent(id || "General"));
        live.setView("Settings");
      } else if (
        ["projects", "memory", "automations", "tools", "agents"].includes(page)
      )
        live.setView((page[0].toUpperCase() + page.slice(1)) as View);
    };
    if (!routeReady.current) {
      routeReady.current = true;
      apply();
      setRouting(true);
    }
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [s.loaded, s.adapter, s.data.conversations]);
  useEffect(() => {
    if (!routing) return;
    let hash =
      s.view === "Chats" && current
        ? `/chat/${current.id}`
        : chat
          ? `/bot/${s.agentId}`
          : s.view === "Settings"
            ? `/settings/${encodeURIComponent(settingsSection)}`
            : `/${s.view.toLowerCase()}`;
    if (s.view === "Tasks" && location.hash.startsWith("#/tasks/"))
      hash = location.hash.slice(1);
    if (location.hash !== `#${hash}`)
      window.history.pushState(window.history.state, "", `#${hash}`);
    if (!embedded)
      document.title = `${chat ? current?.title || bot?.name || "Chat" : s.view} · Kozmo`;
  }, [
    s.view,
    s.conversationId,
    s.agentId,
    settingsSection,
    routing,
    current?.title,
    embedded,
  ]);
  useEffect(() => {
    const dismiss = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      rootRef.current
        ?.querySelectorAll<HTMLDetailsElement>(".kd-more-nav[open]")
        .forEach((menu) => {
          if (
            event instanceof KeyboardEvent ||
            !menu.contains(event.target as Node)
          ) {
            menu.open = false;
            if (event instanceof KeyboardEvent)
              menu.querySelector("summary")?.focus();
          }
        });
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, []);
  useEffect(() => {
    setBrowser(false);
    setInspector(null);
  }, [s.view, s.conversationId, s.agentId]);
  const connectionLabel =
    s.adapter?.mode === "demo"
      ? "Demo · scripted replies"
      : s.connectionState === "online"
        ? s.nativeConnection
          ? "Local Core connected"
          : `Connected to ${s.coreUrl ? new URL(s.coreUrl).host : "Core"}`
        : s.connectionState === "connecting"
          ? "Connecting to Core…"
          : s.connectionState === "reconnecting"
            ? "Reconnecting to Core…"
            : "Core offline";
  const sidebar = (
    <aside className="kd-sidebar">
      <div className="kd-sidebar-brand">
        <button
          className="kd-brand-button"
          aria-label="Kozmo home"
          title="Kozmo home"
          onClick={() => {
            s.newChat("kozmo");
            s.setView("Home");
            setMobileNav(false);
          }}
        >
          <Logo size={22} />
        </button>
        <div className="kd-brand-actions">
          <button
            className="kd-round-btn"
            aria-label={`Search & commands (${modifier} K)`}
            title={`Search & commands (${modifier} K)`}
            onClick={() => {
              setSearch(true);
              setMobileNav(false);
            }}
          >
            <Search size={16} />
          </button>
          <button
            className="kd-round-btn"
            aria-label={`New chat (${modifier} N)`}
            title={`New chat (${modifier} N)`}
            onClick={() => {
              s.newChat(s.agentId);
              setMobileNav(false);
            }}
          >
            <Plus size={17} />
          </button>
          <details
            className="kd-more-nav"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("button"))
                event.currentTarget.open = false;
            }}
          >
            <summary
              className="kd-icon-btn"
              aria-label="Workspace menu"
              title="Projects, memory & more"
            >
              <MoreHorizontal size={17} />
            </summary>
            <div>
              {(
                [
                  "Projects",
                  "Agents",
                  "Memory",
                  "Automations",
                  "Tools",
                ] as const
              ).map((v) => {
                const Icon = icons[v];
                return (
                  <button key={v} onClick={() => navigate(v)}>
                    <Icon size={17} />
                    <span>{v === "Agents" ? "Manage bots" : v}</span>
                  </button>
                );
              })}
              <button
                aria-label="Conversation history"
                title="History"
                onClick={() => {
                  setHistory(true);
                  setMobileNav(false);
                }}
              >
                <History size={17} />
                <span>History</span>
              </button>
            </div>
          </details>
        </div>
      </div>
      <div className="kd-sidebar-scroll">
        <BotList s={s} onOpen={() => setMobileNav(false)} />
        <section
          className="kd-sidebar-conversations"
          aria-label={`Conversations with ${bot?.name || "this bot"}`}
        >
          <div className="kd-sidebar-section-head">
            <h2>Conversations</h2>
            <button
              className="kd-icon-btn"
              aria-label={`New chat with ${bot?.name || "bot"}`}
              onClick={() => s.newChat(s.agentId)}
            >
              <Plus size={15} />
            </button>
          </div>
          {conversations.length ? (
            conversations.map((c) => (
              <div
                key={c.id}
                className="kd-sidebar-chat"
                data-current={current?.id === c.id && chat}
              >
                <button
                  title={c.title}
                  aria-current={
                    current?.id === c.id && chat ? "page" : undefined
                  }
                  onClick={() => {
                    s.openChat(c);
                    setMobileNav(false);
                  }}
                >
                  <span>
                    {c.pinned ? "⌁ " : ""}
                    {c.title}
                  </span>
                  <small>
                    {c.id === s.activeConversationId && s.busy
                      ? "Reply in progress"
                      : c.messages.at(-1)?.content.slice(0, 75)}
                  </small>
                </button>
                <ConversationActions s={s} conversation={c} />
              </div>
            ))
          ) : (
            <p>No conversations yet</p>
          )}
          <button
            className="kd-text-btn"
            onClick={() => {
              setHistory(true);
              setMobileNav(false);
            }}
          >
            View all conversations
          </button>
        </section>
      </div>
      <nav className="kd-side-tools" aria-label="Workspace">
        {(["Tasks", "Approvals", "Settings"] as const).map((v) => {
          const Icon = icons[v];
          return (
            <button
              key={v}
              className={s.view === v ? "active" : ""}
              aria-current={s.view === v ? "page" : undefined}
              aria-label={v}
              title={v}
              onClick={() => navigate(v)}
            >
              <Icon size={17} />
              <span>{v}</span>
              {v === "Tasks" && activeTasks > 0 && (
                <small
                  className="kd-nav-work-count"
                  title="Runs including delegated children"
                >
                  {activeTasks}
                </small>
              )}
              {v === "Approvals" && <ApprovalCount />}
              {v === "Settings" && (
                <span
                  className="kd-connection-indicator"
                  data-connection={
                    s.adapter?.mode === "demo" ? "demo" : s.connectionState
                  }
                  role="img"
                  aria-label={connectionLabel}
                  title={connectionLabel}
                />
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
  return (
    <AppearanceContext.Provider value={s.data.agents}>
      <div
        ref={rootRef}
        data-theme={prefs.theme}
        className={`kozmo-workspace ${!s.adapter ? "kd-disconnected" : ""} ${prefs.compact ? "kd-compact" : ""} ${prefs.reduceMotion ? "kd-reduced-motion" : ""} ${embedded ? "kd-embedded" : ""} ${collapsed ? "kd-sidebar-collapsed" : ""} ${narrow ? "kd-auto-rail" : ""} ${mobileNav ? "kd-mobile-nav-open" : ""}`}
      >
        <a
          className="kd-skip-link"
          href="#workspace-main"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("workspace-main")?.focus();
          }}
        >
          Skip to content
        </a>
        {narrow && mobileNav ? (
          <dialog
            ref={navDialog}
            className="kd-nav-dialog"
            aria-label="Workspace navigation"
            onCancel={() => setMobileNav(false)}
          >
            {sidebar}
            <button
              className="kd-nav-close kd-icon-btn"
              aria-label="Close navigation"
              onClick={() => setMobileNav(false)}
            >
              <X size={18} />
            </button>
          </dialog>
        ) : (
          sidebar
        )}
        <div className="kd-main">
          <header className="kd-topbar">
            <div>
              <button
                className="kd-icon-btn"
                aria-label={
                  narrow
                    ? "Open navigation"
                    : collapsed
                      ? "Expand sidebar"
                      : "Collapse sidebar"
                }
                aria-expanded={narrow ? mobileNav : !collapsed}
                title={`${modifier} B`}
                onClick={() => (narrow ? setMobileNav(true) : toggleCollapse())}
              >
                {collapsed || narrow ? (
                  <Menu size={18} />
                ) : (
                  <PanelLeftClose size={18} />
                )}
              </button>
              {chat && bot ? (
                <span className="kd-topbar-bot">
                  <AgentAvatar id={bot.id} kind={bot.avatar} size={22} />
                  <strong>{bot.name}</strong>
                  <small>
                    {current?.title ||
                      (bot.id === "kozmo" ? "Chief of staff" : bot.description)}
                  </small>
                </span>
              ) : (
                <strong>{s.view === "Agents" ? "Bots" : s.view}</strong>
              )}
            </div>
            {chat && (
              <div className="kd-topbar-actions">
                {s.adapter?.mode === "demo" && (
                  <button
                    className="kd-topbar-pill"
                    aria-pressed={browser}
                    aria-label="Browser"
                    onClick={() => {
                      setBrowser((v) => !v);
                      setInspector(null);
                    }}
                  >
                    <Globe size={15} />
                    <span>Browser</span>
                  </button>
                )}
                <button
                  className="kd-icon-btn"
                  aria-label="Show activity"
                  aria-pressed={!!inspector}
                  onClick={() => {
                    setInspector((x) => (x ? null : {}));
                    setBrowser(false);
                  }}
                >
                  <PanelRightOpen size={18} />
                </button>
                {current && (
                  <button
                    className="kd-topbar-pill"
                    aria-label="New chat"
                    onClick={() => s.newChat(s.agentId)}
                  >
                    <Plus size={15} />
                    <span>New chat</span>
                  </button>
                )}
              </div>
            )}
          </header>
          {s.adapter?.mode === "remote" && s.connectionState !== "online" && (
            <div className="kd-error-banner" role="status">
              <span>
                {s.connectionState === "reconnecting"
                  ? "Reconnecting to Core…"
                  : "Core is offline. Your draft is kept."}
              </span>
              <button onClick={() => void s.retryConnection()}>
                Retry connection
              </button>
            </div>
          )}
          {s.error && (
            <div className="kd-error-banner" role="alert">
              <span>{s.error}</span>
              <button aria-label="Dismiss error" onClick={() => s.setError("")}>
                <X size={15} />
              </button>
            </div>
          )}
          <div className="kd-content-row">
            <main
              className="kd-content"
              id="workspace-main"
              tabIndex={-1}
              data-motion-view
              data-view={s.view}
            >
              {!s.loaded ? (
                <div className="kd-loading">
                  <Logo size={30} wordmark={false} />
                  <p>Opening your workspace…</p>
                </div>
              ) : !s.adapter && s.view !== "Settings" ? (
                <div className="kd-connect-screen">
                  <AgentAvatar id="kozmo" size={76} />
                  <h1>Connect Kozmo Core</h1>
                  <p>
                    Connect the service that runs your bots and keeps your
                    conversations.
                  </p>
                  {s.nativeConnection && (
                    <button
                      className="kd-button"
                      onClick={() => void s.retryConnection()}
                      disabled={s.connectionState === "connecting"}
                    >
                      Retry local Core
                    </button>
                  )}
                  <ConnectionForm s={s} />
                  <button className="kd-text-btn" onClick={s.useDemo}>
                    Explore the sample workspace
                  </button>
                </div>
              ) : (
                <>
                  {s.view === "Home" ? (
                    <Home s={s} />
                  ) : s.view === "Chats" ? (
                    <Chats s={s} />
                  ) : s.view === "Agents" ? (
                    <Agents s={s} />
                  ) : s.view === "Projects" ? (
                    <Projects s={s} />
                  ) : s.view === "Automations" ? (
                    <Automations s={s} />
                  ) : s.view === "Memory" ? (
                    <Memories s={s} />
                  ) : s.view === "Approvals" ? (
                    <ApprovalsInbox s={s} />
                  ) : s.view === "Tools" ? (
                    <Tools s={s} />
                  ) : s.view === "Settings" ? (
                    <Settings
                      s={s}
                      key={settingsSection}
                      initialSection={settingsSection}
                    />
                  ) : null}
                  <div hidden={s.view !== "Tasks"} className="kd-task-mount">
                    <Tasks s={s} />
                  </div>
                </>
              )}
            </main>
            {chat && browser && (
              <BrowserPanel s={s} onClose={() => setBrowser(false)} />
            )}
            {(chat || s.view === "Tasks") && inspector && (
              <RunInspector
                s={s}
                selection={inspector}
                onClose={() => setInspector(null)}
              />
            )}
          </div>
        </div>
        <Toasts s={s} />
        {history && (
          <ConversationHistory s={s} onClose={() => setHistory(false)} />
        )}
        {search && (
          <CommandMenu
            s={s}
            onClose={closeSearch}
            onHistory={() => setHistory(true)}
            onCollapse={toggleCollapse}
            onShortcuts={() => setShortcuts(true)}
            modifier={modifier}
          />
        )}
        {shortcuts && (
          <Dialog
            title="Keyboard shortcuts"
            onClose={() => setShortcuts(false)}
          >
            <dl className="kd-keyboard-map">
              {[
                [`${modifier} K`, "Search & commands"],
                [`${modifier} N`, "New chat with the current bot"],
                [`${modifier} ,`, "Open Settings"],
                [`${modifier} B`, "Toggle sidebar"],
                [`${modifier} .`, "Stop bot and delegated work"],
                ["Enter", "Send a message"],
                ["Shift+Enter", "New line"],
                ["Escape", "Dismiss the top menu or dialog"],
              ].map(([keys, action]) => (
                <div key={keys}>
                  <dt>
                    <kbd>{keys}</kbd>
                  </dt>
                  <dd>{action}</dd>
                </div>
              ))}
            </dl>
          </Dialog>
        )}
        {s.onboarding && <Onboarding s={s} />}
      </div>
    </AppearanceContext.Provider>
  );
}
export default Workspace;
