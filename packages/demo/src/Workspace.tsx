"use client";
import { useCallback, useEffect, useState, useRef, useId } from "react";
import {
  BookOpen,
  Check,
  Folder,
  Home as HomeIcon,
  Layers,
  Menu,
  MessageSquare,
  PanelRightOpen,
  Plus,
  Search,
  History,
  Settings as SettingsIcon,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { Logo } from "@kozmo/ui";
import { Home, Chats, ContextPanel, ConversationHistory } from "./HomeChat";
import { Agents, Projects, Automations, Memories, Tools } from "./Management";
import { Settings, Onboarding, ConnectionForm } from "./Settings";
import { Tasks } from "./Tasks";
import { AppearanceContext, AgentAvatar, SearchDialog } from "./components";
import { useWorkspace, views } from "./useWorkspace";
import { useWorkspaceMotion } from "./motion";
import "./motion.css";
import "./workspace.css";
import "./theme.css";
import type { View } from "./useWorkspace";
const icons = {
  Home: HomeIcon,
  Chats: MessageSquare,
  Agents: Layers,
  Projects: Folder,
  Automations: Zap,
  Memory: BookOpen,
  Tools: Terminal,
  Tasks: Layers,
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
  const motion = useWorkspaceMotion();
  const focusComposer = () =>
    window.matchMedia("(pointer: coarse)").matches
      ? null
      : rootRef.current?.querySelector<HTMLTextAreaElement>(
          ".kd-composer textarea",
        ) || null;
  const s = {
    ...state,
    openAgent: (id: string) =>
      motion.transition(() => state.openAgent(id), {
        agentId: id,
        direction: "forward",
        focus: focusComposer,
      }),
    openChat: (conversation: Parameters<typeof state.openChat>[0]) =>
      motion.transition(() => state.openChat(conversation), {
        agentId: conversation.agentId,
        direction: "forward",
      }),
    newChat: (id?: string, initialPrompt?: string) =>
      motion.transition(() => state.newChat(id, initialPrompt), {
        agentId: id || state.agentId,
        direction: "forward",
        focus: focusComposer,
      }),
    setView: (next: View | ((previous: View) => View)) => {
      const view = typeof next === "function" ? next(state.view) : next;
      motion.transition(() => state.setView(view), {
        agentId: state.agentId,
        direction: view === "Home" ? "back" : "forward",
      });
    },
  };
  const rootRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLButtonElement>(null);
  const mobileNavigationId = useId();
  const [prefs, setPrefs] = useState({
    name: "Personal workspace",
    compact: false,
    reduceMotion: false,
    theme: "dark",
  });
  const [modifier, setModifier] = useState("Ctrl");
  useEffect(() => {
    setModifier(/Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl");
  }, []);
  const [collapsed, setCollapsed] = useState(false);
  const [settingsSection, setSettingsSection] = useState("General");
  const [mobileNav, setMobileNav] = useState(false);
  const navDialog = useRef<HTMLDialogElement>(null);
  const [smallScreen, setSmallScreen] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 620px)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(max-width: 620px)");
    const update = () => {
      setSmallScreen(media.matches);
      if (!media.matches) setMobileNav(false);
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const el = navDialog.current;
    if (smallScreen && mobileNav) el?.showModal();
    else el?.close();
    return () => el?.close();
  }, [smallScreen, mobileNav]);
  const [context, setContext] = useState(false);
  const [search, setSearch] = useState(false);
  const [history, setHistory] = useState(false);
  const closeSearch = useCallback(() => setSearch(false), []);
  useEffect(() => {
    const restore = () => {
      setMobileNav(false);
      setContext(false);
      setSearch(false);
      setHistory(false);
      requestAnimationFrame(() => {
        const heading =
          rootRef.current?.querySelector<HTMLElement>(".kd-main h1");
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      });
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (s.onboarding || document.querySelector("dialog[open]")) return;
      if (embedded && !rootRef.current?.contains(document.activeElement))
        return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((x) => !x);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        s.newChat();
      }
      if (e.key === "Escape") {
        setMobileNav(false);
      }
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [s, embedded]);
  useEffect(() => {
    function load() {
      try {
        const p = JSON.parse(localStorage.getItem("kozmo:preferences") || "{}");
        setPrefs({
          name: p.name || "Personal workspace",
          compact: !!p.compact,
          reduceMotion: !!p.reduceMotion,
          theme: ["light", "dark", "system"].includes(p.theme)
            ? p.theme
            : "dark",
        });
        if (p.defaultAgent) s.setAgentId(p.defaultAgent);
      } catch {}
    }
    load();
    window.addEventListener("kozmo:preferences", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("kozmo:preferences", load);
      window.removeEventListener("storage", load);
    };
  }, []);
  const navigate = (view: View, section = "General") => {
    if (view === "Settings") setSettingsSection(section);
    s.setView(view);
    setMobileNav(false);
  };
  const current = s.data.conversations.find((c) => c.id === s.conversationId);
  const orderedConversations = [...s.data.conversations].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
  const bots = s.data.agents
    .filter((a) => !a.archived)
    .sort(
      (a, b) =>
        Number(b.favorite) - Number(a.favorite) ||
        (a.order ?? 0) - (b.order ?? 0),
    );
  // Favourites first, then the rest, so the three tiles are always filled.
  const tiles = bots.slice(0, 3);
  const rest = bots.filter((a) => !tiles.includes(a));
  const bot = s.data.agents.find((a) => a.id === s.agentId);
  const activeBot = ["Chats", "Home"].includes(s.view) ? s.agentId : "";
  const lastLine = (agentId: string) => {
    const message = orderedConversations
      .find((c) => c.agentId === agentId)
      ?.messages.at(-1);
    return (
      message?.content
        .replace(/[*_`#>[\]()]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 80) ?? ""
    );
  };
  const activeTasks = s.data.tasks.filter((task) =>
    ["queued", "running", "awaiting_approval"].includes(task.status),
  ).length;
  const initials = prefs.name.trim().slice(0, 1).toUpperCase() || "K";
  const sidebar = (
    <aside id={mobileNavigationId} className="kd-sidebar" inert={s.onboarding}>
      <div className="kd-sidebar-brand">
        <button
          className="kd-brand-button"
          aria-label="Kozmo home"
          onClick={() => navigate("Home")}
        >
          <Logo size={22} />
        </button>
        <span className="kd-brand-actions">
          <button
            className="kd-round-btn"
            aria-label={`Search (${modifier} K)`}
            title={`Search (${modifier} K)`}
            onClick={() => {
              setSearch(true);
              setMobileNav(false);
            }}
          >
            <Search size={16} />
          </button>
          <button
            className="kd-round-btn"
            disabled={s.busy}
            aria-label={`New chat (${modifier} N)`}
            title={`New chat (${modifier} N)`}
            onClick={() => {
              s.newChat();
              setMobileNav(false);
            }}
          >
            <Plus size={17} />
          </button>
        </span>
      </div>
      <div className="kd-bots" role="group" aria-label="Bots">
        <div className="kd-bot-tiles">
          {tiles.map((a) => (
            <button
              key={a.id}
              className={`kd-bot-tile ${activeBot === a.id ? "active" : ""}`}
              aria-current={activeBot === a.id ? "true" : undefined}
              onClick={() => {
                s.openAgent(a.id);
                setMobileNav(false);
              }}
            >
              <AgentAvatar kind={a.avatar} id={a.id} size={46} />
              <span>{a.name}</span>
            </button>
          ))}
        </div>
        {rest.map((a) => {
          const preview = lastLine(a.id);
          return (
            <button
              key={a.id}
              className={`kd-bot-row ${activeBot === a.id ? "active" : ""}`}
              aria-current={activeBot === a.id ? "true" : undefined}
              onClick={() => {
                s.openAgent(a.id);
                setMobileNav(false);
              }}
            >
              <AgentAvatar kind={a.avatar} id={a.id} size={32} />
              <span>
                <strong>{a.name}</strong>
                <small>{preview || a.description}</small>
              </span>
            </button>
          );
        })}
        <button
          className="kd-bot-row kd-bot-new"
          onClick={() => {
            navigate("Agents");
            s.setCreatingAgent(true);
          }}
        >
          <span className="kd-bot-new-icon">
            <Plus size={16} />
          </span>
          <span>
            <strong>New bot</strong>
          </span>
        </button>
      </div>
      <nav className="kd-side-tools" aria-label="Workspace">
        {(
          [
            ["Agents", "Bots"],
            ["Projects", "Projects"],
            ["Memory", "Memory"],
            ["Tasks", "Tasks"],
            ["Automations", "Automations"],
            ["Tools", "Tools"],
          ] as [View, string][]
        ).map(([v, label]) => {
          const Icon = icons[v];
          return (
            <button
              key={v}
              className={s.view === v ? "active" : ""}
              aria-current={s.view === v ? "page" : undefined}
              onClick={() => navigate(v)}
            >
              <Icon size={16} />
              <span>{label}</span>
              {v === "Tasks" && activeTasks > 0 && (
                <small className="kd-nav-work-count">{activeTasks}</small>
              )}
            </button>
          );
        })}
        <button
          onClick={() => {
            setHistory(true);
            setMobileNav(false);
          }}
        >
          <History size={16} />
          <span>History</span>
        </button>
      </nav>
      <div className="kd-sidebar-bottom">
        <button
          className={`kd-user-row ${s.view === "Settings" ? "active" : ""}`}
          data-connection={
            s.adapter?.mode === "demo" ? "demo" : s.connectionState
          }
          aria-label="Settings and connection"
          onClick={() => navigate("Settings")}
        >
          <span className="kd-personal-icon">{initials}</span>
          <span>
            <strong>{prefs.name}</strong>
            <small>
              <span className="kd-status-dot" />
              {s.adapter?.mode === "demo"
                ? "Demo, scripted replies"
                : s.connectionState === "online"
                  ? "Connected to Core"
                  : s.connectionState === "connecting"
                    ? "Connecting…"
                    : s.connectionState === "reconnecting"
                      ? "Reconnecting…"
                      : "Offline"}
            </small>
          </span>
          <SettingsIcon size={16} />
        </button>
      </div>
    </aside>
  );
  return (
    <AppearanceContext.Provider value={s.data.agents}>
      <div
        ref={rootRef}
        data-theme={prefs.theme}
        className={`kozmo-workspace ${!s.adapter ? "kd-disconnected" : ""} ${prefs.compact ? "kd-compact" : ""} ${prefs.reduceMotion ? "kd-reduced-motion" : ""} ${embedded ? "kd-embedded" : ""} ${collapsed ? "kd-sidebar-collapsed" : ""} ${mobileNav ? "kd-mobile-nav-open" : ""}`}
      >
        {smallScreen ? (
          <dialog
            ref={navDialog}
            className="kd-nav-dialog"
            aria-label="Workspace navigation"
            onCancel={() => setMobileNav(false)}
          >
            {sidebar}
            <button
              className="kd-mobile-shade"
              aria-label="Close navigation"
              onClick={() => setMobileNav(false)}
            />
          </dialog>
        ) : (
          sidebar
        )}
        <div className="kd-main" inert={s.onboarding}>
          <header className="kd-topbar">
            <div>
              <button
                className="kd-icon-btn kd-mobile-menu"
                ref={mobileMenuRef}
                aria-controls={mobileNavigationId}
                aria-label="Open navigation"
                aria-expanded={mobileNav}
                onClick={() => setMobileNav(true)}
              >
                <Menu size={18} />
              </button>
              {collapsed && (
                <button
                  className="kd-icon-btn"
                  aria-label="Expand sidebar"
                  onClick={() => setCollapsed(false)}
                >
                  <Menu size={17} />
                </button>
              )}
              {["Chats", "Home"].includes(s.view) && bot && (
                <span className="kd-topbar-bot">
                  <AgentAvatar kind={bot.avatar} id={bot.id} size={20} />
                  <strong>{bot.name}</strong>
                  {current && current.messages.length > 0 && (
                    <small>{current.title}</small>
                  )}
                </span>
              )}
            </div>
            <div className="kd-topbar-actions">
              {s.adapter?.mode === "demo" && (
                <span className="kd-mobile-demo">Demo</span>
              )}
              <span className="kd-browser-note">
                Browser is available in the desktop app.
              </span>
              <span className="kd-topbar-divider" />
              <button
                className={`kd-icon-btn ${context ? "active" : ""}`}
                aria-label={context ? "Hide activity" : "Show activity"}
                aria-pressed={context}
                onClick={() => {
                  setContext((x) => !x);
                }}
              >
                <PanelRightOpen size={17} />
              </button>
              {["Chats", "Home"].includes(s.view) &&
                current &&
                current.messages.length > 0 && (
                  <button
                    className="kd-topbar-pill"
                    aria-label="New chat"
                    disabled={s.busy}
                    title={
                      s.busy
                        ? "Stop the response before starting a new chat"
                        : "New chat"
                    }
                    onClick={() => s.newChat(s.agentId)}
                  >
                    <Plus size={14} />
                    <span>New chat</span>
                  </button>
                )}
            </div>
          </header>
          {s.adapter?.mode === "remote" && s.connectionState !== "online" && (
            <div className="kd-error-banner" role="status">
              <span>
                {s.connectionState === "connecting" ||
                s.connectionState === "reconnecting"
                  ? "Reconnecting to Core…"
                  : "Core is offline. Your draft and open conversation are kept."}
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
                  <h1>Connect your workspace</h1>
                  <p>
                    A place for your bots, their tools and your next idea.
                    Connect Kozmo Core to get started.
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
                    Explore the sample demo
                  </button>
                </div>
              ) : s.view === "Home" ? (
                <Home
                  s={s}
                  onSubscriptions={() => navigate("Settings", "Subscriptions")}
                />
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
              ) : s.view === "Tasks" ? (
                <Tasks s={s} />
              ) : s.view === "Tools" ? (
                <Tools s={s} />
              ) : (
                <Settings
                  key={settingsSection}
                  s={s}
                  initialSection={settingsSection}
                />
              )}
            </main>
            {context && (
              <ContextPanel s={s} onClose={() => setContext(false)} />
            )}
          </div>
        </div>
        {s.notice && (
          <div className="kd-toast" role="status">
            <Check size={15} />
            {s.notice}
          </div>
        )}
        {history && (
          <ConversationHistory s={s} onClose={() => setHistory(false)} />
        )}
        {search && (
          <SearchDialog
            onClose={closeSearch}
            items={[
              ...views.map((v) => ({
                id: v,
                label: v === "Agents" ? "Bots" : v,
                type: "Page",
              })),
              ...s.data.agents.map((a) => ({
                id: a.id,
                label: a.name,
                type: "Bot",
              })),
              ...s.data.conversations.map((c) => ({
                id: c.id,
                label: c.title,
                type: "Conversation",
              })),
            ]}
            onSelect={(id, type) => {
              if (type === "Page") navigate(id as View);
              else if (type === "Bot") s.openAgent(id);
              else {
                const c = s.data.conversations.find((c) => c.id === id);
                if (c) s.openChat(c);
              }
              setSearch(false);
            }}
          />
        )}
        {s.onboarding && <Onboarding s={s} />}
      </div>
    </AppearanceContext.Provider>
  );
}
export default Workspace;
