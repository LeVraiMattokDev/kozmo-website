"use client";
import { useState, useEffect, useRef } from "react";
import {
  Plus,
  MoreHorizontal,
  Copy,
  Archive,
  ArrowUpRight,
  Star,
  Pencil,
  Folder,
  Search,
  Clock,
  CalendarDays,
  Terminal,
  Globe,
  Code2,
  Plug,
  HardDrive,
  ShieldCheck,
  MessageSquare,
  FileText,
} from "lucide-react";
import type { Agent, Automation, Project, Tool } from "@kozmo/types";
import type { WorkspaceState } from "./useWorkspace";
import { AgentAvatar, Dialog, Empty, toolName } from "./components";
import { BotSettings } from "./BotSettings";
import { BotMemory } from "./BotMemory";
import { newBot } from "./BotTemplates";
import { modelLabel, useModels } from "./useModels";
const id = () => crypto.randomUUID();
export function Agents({ s }: { s: WorkspaceState }) {
  const [editing, setEditing] = useState<Agent | null>(null);
  const [section, setSection] = useState("Profile");
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const catalog = useModels(s.adapter);
  const create = () => {
    setEditing(newBot(s.data.agents));
    setCreating(true);
    setSection("Profile");
  };
  useEffect(() => {
    if (s.creatingAgent) {
      create();
      s.setCreatingAgent(false);
    }
  }, [s.creatingAgent]);
  useEffect(() => {
    const open = (event: Event) => {
      const detail = (
        event as CustomEvent<{ agentId: string; section?: string }>
      ).detail;
      const agent = s.data.agents.find((agent) => agent.id === detail.agentId);
      if (agent) {
        setSection(detail.section || "Profile");
        setCreating(false);
        setEditing(agent);
      } else s.setNotice("This bot is no longer available.");
    };
    window.addEventListener("kozmo:bot-settings", open);
    return () => window.removeEventListener("kozmo:bot-settings", open);
  }, [s.data.agents]);
  const bots = s.data.agents
    .filter(
      (agent) =>
        (filter === "archived" ? agent.archived : !agent.archived) &&
        (filter !== "pinned" || agent.favorite) &&
        `${agent.name} ${agent.description}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (editing && !creating)
    return (
      <BotSettings
        key={editing.id}
        s={s}
        agent={editing}
        initialSection={section}
        onClose={() => setEditing(null)}
      />
    );
  return (
    <div className="kd-page">
      <div className="kd-page-head">
        <div>
          <h1>Your bots</h1>
          <p>
            A job, a model, and a familiar place to pick up the conversation.
          </p>
        </div>
        <button className="kd-button primary" onClick={create}>
          <Plus size={15} />
          New bot
        </button>
      </div>
      <label className="kd-search-input kd-gallery-search">
        <Search size={16} />
        <input
          aria-label="Search bots"
          placeholder="Search bots…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      <div className="kd-filter-tabs">
        {[
          ["all", "All bots"],
          ["pinned", "Pinned"],
          ["archived", "Archived"],
        ].map(([value, label]) => (
          <button
            key={value}
            className={filter === value ? "active" : ""}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="kd-agents-grid">
        {bots.map((agent) => (
          <article className="kd-agent-card" key={agent.id}>
            <div className="kd-agent-card-top">
              <AgentAvatar
                kind={agent.avatar}
                id={agent.id}
                appearance={agent.appearance}
                size={46}
              />
              <button
                className={`kd-icon-btn ${agent.favorite ? "is-pinned" : ""}`}
                aria-label={`${agent.favorite ? "Unpin" : "Pin"} ${agent.name}`}
                aria-pressed={agent.favorite}
                onClick={() =>
                  void s.save("agents", { ...agent, favorite: !agent.favorite })
                }
              >
                <Star
                  size={16}
                  fill={agent.favorite ? "currentColor" : "none"}
                />
              </button>
            </div>
            <h2>{agent.name}</h2>
            <p>{agent.description || "General-purpose bot"}</p>
            <div className="kd-agent-meta">
              <span>
                {agent.model
                  ? modelLabel(agent.model, catalog.models)
                  : `Workspace default · ${modelLabel(catalog.workspaceDefault, catalog.models)}`}
              </span>
              <span>Memory {agent.memoryEnabled ? "on" : "off"}</span>
            </div>
            <div className="kd-agent-card-actions">
              <button onClick={() => s.openAgent(agent.id)}>
                Chat with {agent.name}
                <ArrowUpRight size={15} />
              </button>
              <button
                className="kd-icon-btn"
                aria-label={`Open ${agent.name} settings`}
                onClick={() => {
                  setSection("Profile");
                  setEditing(agent);
                }}
              >
                <Pencil size={14} />
              </button>
            </div>
            <details className="kd-agent-extra-actions">
              <summary
                className="kd-icon-btn"
                aria-label={`More actions for ${agent.name}`}
              >
                <MoreHorizontal size={18} />
              </summary>
              <div className="kd-agent-menu">
                <button
                  className="kd-text-btn"
                  onClick={() => {
                    setSection("Memory");
                    setEditing(agent);
                  }}
                >
                  View memory
                </button>
                <button
                  className="kd-text-btn"
                  onClick={() =>
                    void s.save("agents", {
                      ...agent,
                      id: id(),
                      name: `${agent.name} copy`.slice(0, 48),
                      favorite: false,
                      order:
                        Math.max(
                          0,
                          ...s.data.agents.map((bot) => bot.order || 0),
                        ) + 1,
                    })
                  }
                >
                  <Copy size={14} />
                  Duplicate
                </button>
                <button
                  className="kd-text-btn"
                  onClick={() =>
                    void s.save("agents", {
                      ...agent,
                      archived: !agent.archived,
                    })
                  }
                >
                  <Archive size={14} />
                  {agent.archived ? "Restore bot" : "Archive bot"}
                </button>
              </div>
            </details>
          </article>
        ))}
      </div>
      {!bots.length && (
        <Empty
          title={
            search
              ? `No bots match “${search}”.`
              : filter === "archived"
                ? "No archived bots."
                : "No bots yet."
          }
          description={
            search
              ? "Try another name or role."
              : "Create a bot for the work you want to do."
          }
        />
      )}
      {editing && creating && (
        <BotSettings
          s={s}
          agent={editing}
          creating
          onClose={() => {
            setEditing(null);
            setCreating(false);
          }}
        />
      )}
    </div>
  );
}
export function Projects({ s }: { s: WorkspaceState }) {
  const [editing, setEditing] = useState<Project | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [task, setTask] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const project = s.data.projects.find((p) => p.id === selected);
  const blank = (): Project => ({
    id: id(),
    name: "",
    description: "",
    instructions: "",
    agentIds: [],
    fileIds: [],
    tasks: [],
  });
  const startConversation = async (agentId: string) => {
    if (!s.adapter || !project) return;
    try {
      const bot = s.data.agents.find((a) => a.id === agentId);
      const c = await s.adapter.createConversation({
        title: `${project.name} · New conversation`,
        agentId,
        model: bot?.model || s.model,
        projectId: project.id,
      });
      await s.refresh();
      s.openChat(c);
    } catch (error) {
      s.setError(
        error instanceof Error
          ? error.message
          : "Could not create a conversation.",
      );
    }
  };
  return (
    <div className="kd-page">
      <div className="kd-page-head">
        <div>
          <h1>{project?.name || "Your projects"}</h1>
          <p>
            {project?.description ||
              "Group related conversations and assign bots to each project."}
          </p>
        </div>
        <button
          className="kd-button primary"
          onClick={() => setEditing(project || blank())}
        >
          {project ? <Pencil size={15} /> : <Plus size={15} />}{" "}
          {project ? "Edit project" : "New project"}
        </button>
      </div>
      {project ? (
        <>
          <button className="kd-text-btn" onClick={() => setSelected(null)}>
            ← All projects
          </button>
          <div className="kd-project-detail">
            <section>
              <h2>Instructions</h2>
              <p>
                {project.instructions ||
                  "Add project instructions to give your bots shared context."}
              </p>
              <h2>Crew</h2>
              <div className="kd-project-crew">
                {s.data.agents
                  .filter((a) => project.agentIds.includes(a.id))
                  .map((a) => (
                    <button
                      key={a.id}
                      onClick={() => void startConversation(a.id)}
                    >
                      <AgentAvatar kind={a.avatar} id={a.id} size={28} />
                      {a.name}
                    </button>
                  ))}
              </div>
              <h2>Conversations</h2>
              {s.data.conversations
                .filter((c) => c.projectId === project.id)
                .map((c) => (
                  <button
                    key={c.id}
                    className="kd-project-conversation"
                    onClick={() => s.openChat(c)}
                  >
                    <MessageSquare size={15} />
                    {c.title}
                  </button>
                ))}
              <button
                className="kd-button"
                onClick={() =>
                  void startConversation(project.agentIds[0] || s.agentId)
                }
              >
                <Plus size={14} />
                New project conversation
              </button>
              <h2>Files</h2>
              <p className="kd-muted">
                {project.fileIds.length
                  ? `${project.fileIds.length} attached files`
                  : "No project files yet."}
              </p>
              {s.adapter?.mode === "demo" ||
              s.capabilities.includes("attachments") ? (
                <>
                  <button
                    type="button"
                    className="kd-button kd-file-label"
                    onClick={() => fileInput.current?.click()}
                  >
                    <Plus size={14} /> Add a file
                  </button>
                  <input
                    type="file"
                    ref={fileInput}
                    hidden
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file && s.adapter) {
                        try {
                          const record = await s.adapter.uploadFile(
                            file,
                            project.id,
                          );
                          await s.save("projects", {
                            ...project,
                            fileIds: [...project.fileIds, record.id],
                          });
                          s.setNotice(
                            s.adapter.mode === "demo"
                              ? "File metadata saved in demo; contents were not uploaded."
                              : "File uploaded",
                          );
                        } catch (error) {
                          s.setError(
                            error instanceof Error
                              ? error.message
                              : "Upload failed",
                          );
                        }
                      }
                    }}
                  />
                  {s.adapter?.mode === "demo" && (
                    <p className="kd-muted">
                      Demo keeps file names only. File contents are not
                      uploaded.
                    </p>
                  )}
                </>
              ) : (
                <p className="kd-muted">
                  File uploads are not available on this connection.
                </p>
              )}
              {project.fileIds.map((fileId) => {
                const file = s.data.files.find((f) => f.id === fileId);
                return (
                  <div className="kd-project-file" key={fileId}>
                    <FileText size={15} />
                    <span>{file?.name || "Attached file"}</span>
                    <button
                      className="kd-icon-btn"
                      aria-label={`Remove ${file?.name || "file"} from project`}
                      onClick={() =>
                        void s.save("projects", {
                          ...project,
                          fileIds: project.fileIds.filter(
                            (id) => id !== fileId,
                          ),
                        })
                      }
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </section>
            <section>
              <h2>
                Tasks{" "}
                <span>
                  {project.tasks.filter((t) => t.completed).length}/
                  {project.tasks.length}
                </span>
              </h2>
              <div className="kd-project-tasks">
                {project.tasks.map((t) => (
                  <label className={t.completed ? "completed" : ""} key={t.id}>
                    <input
                      type="checkbox"
                      checked={t.completed}
                      onChange={() =>
                        void s.save("projects", {
                          ...project,
                          tasks: project.tasks.map((x) =>
                            x.id === t.id
                              ? { ...x, completed: !x.completed }
                              : x,
                          ),
                        })
                      }
                    />
                    {t.title}
                  </label>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (task.trim()) {
                    await s.save("projects", {
                      ...project,
                      tasks: [
                        ...project.tasks,
                        { id: id(), title: task.trim(), completed: false },
                      ],
                    });
                    setTask("");
                  }
                }}
                className="kd-inline-form"
              >
                <input
                  aria-label="New task"
                  placeholder="Add a task…"
                  value={task}
                  onChange={(e) => setTask(e.target.value)}
                />
                <button
                  className="kd-icon-btn"
                  aria-label="Add task"
                  disabled={!task.trim()}
                >
                  <Plus size={17} />
                </button>
              </form>
            </section>
          </div>
        </>
      ) : (
        <div className="kd-projects-grid">
          {s.data.projects.map((p) => (
            <button
              className="kd-project-card"
              key={p.id}
              onClick={() => setSelected(p.id)}
            >
              <span className="kd-project-folder">
                <Folder size={24} />
              </span>
              <h2>{p.name}</h2>
              <p>{p.description}</p>
              <div>
                <span>
                  {p.tasks.length} {p.tasks.length === 1 ? "task" : "tasks"}
                </span>
                <span>
                  {p.agentIds.length} {p.agentIds.length === 1 ? "bot" : "bots"}
                </span>
                <ArrowUpRight size={16} />
              </div>
            </button>
          ))}
          <button
            className="kd-project-card kd-project-new"
            onClick={() => setEditing(blank())}
          >
            <Plus size={24} />
            <h2>Room for something new</h2>
            <p>A side project, a big question, or your next chapter.</p>
          </button>
        </div>
      )}
      {editing && (
        <Dialog
          title={
            s.data.projects.some((p) => p.id === editing.id)
              ? "Edit project"
              : "Create a project"
          }
          onClose={() => setEditing(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await s.save("projects", editing)) setEditing(null);
            }}
          >
            <label className="kd-field">
              Name
              <input
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
              />
            </label>
            <label className="kd-field">
              Description
              <input
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
              />
            </label>
            <label className="kd-field">
              Shared instructions
              <textarea
                rows={4}
                value={editing.instructions}
                onChange={(e) =>
                  setEditing({ ...editing, instructions: e.target.value })
                }
              />
            </label>
            <fieldset className="kd-fieldset">
              <legend>Project bots</legend>
              {s.data.agents.map((a) => (
                <label className="kd-check" key={a.id}>
                  <input
                    type="checkbox"
                    checked={editing.agentIds.includes(a.id)}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        agentIds: e.target.checked
                          ? [...editing.agentIds, a.id]
                          : editing.agentIds.filter((x) => x !== a.id),
                      })
                    }
                  />
                  {a.name}
                </label>
              ))}
            </fieldset>
            <div className="kd-dialog-actions">
              {s.data.projects.some((p) => p.id === editing.id) && (
                <button
                  className="kd-button danger"
                  type="button"
                  onClick={async () => {
                    if (await s.remove("projects", editing.id))
                      setEditing(null);
                    setSelected(null);
                  }}
                >
                  Delete project
                </button>
              )}
              <button className="kd-button primary">Save project</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
export function Automations({ s }: { s: WorkspaceState }) {
  const [editing, setEditing] = useState<Automation | null>(null);
  const [history, setHistory] = useState<Automation | null>(null);
  const blank = (): Automation => ({
    id: id(),
    name: "",
    prompt: "",
    agentId: s.agentId,
    schedule: "0 9 * * 1-5",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    enabled: false,
    runs: [],
  });
  return (
    <div className="kd-page">
      <div className="kd-page-head">
        <div>
          <h1>Scheduled tasks</h1>
          <p>
            Save prompts and schedules as drafts. Execution requires a supported
            backend.
          </p>
        </div>
        <button
          className="kd-button primary"
          onClick={() => setEditing(blank())}
        >
          <Plus size={15} />
          New automation
        </button>
      </div>
      {s.adapter?.mode === "demo" && (
        <div className="kd-info-banner">
          <Clock size={17} />
          <span>
            <strong>Plan your routines here.</strong> Demo schedules are saved
            as drafts. They only run when supported by a connected backend.
          </span>
        </div>
      )}
      <div className="kd-automation-list">
        {s.data.automations.map((a) => (
          <article key={a.id}>
            <span className="kd-automation-icon">
              <CalendarDays size={21} />
            </span>
            <div>
              <h2>{a.name}</h2>
              <p>{a.prompt}</p>
              <small>
                {scheduleLabel(a.schedule)} · {a.timezone}
              </small>
            </div>
            <span className="kd-status-label">
              {s.adapter?.mode === "demo"
                ? "Draft"
                : a.enabled
                  ? "Active"
                  : "Paused"}
            </span>
            <button
              className="kd-icon-btn"
              aria-label={`Run history for ${a.name}`}
              onClick={() => setHistory(a)}
            >
              <Clock size={17} />
            </button>
            <button
              className="kd-icon-btn"
              aria-label={`Edit ${a.name}`}
              onClick={() => setEditing(a)}
            >
              <Pencil size={16} />
            </button>
          </article>
        ))}
      </div>
      {!s.data.automations.length && (
        <Empty
          title="Make room for a routine"
          description="A morning brief, a weekly review, or a reminder to keep exploring."
        />
      )}
      {editing && (
        <Dialog title="Automation" onClose={() => setEditing(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                new Intl.DateTimeFormat("en", {
                  timeZone: editing.timezone,
                }).format();
              } catch {
                s.setError(
                  "Enter a valid IANA time zone, such as Europe/Zurich.",
                );
                return;
              }
              if (await s.save("automations", editing)) setEditing(null);
            }}
          >
            <label className="kd-field">
              Name
              <input
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
              />
            </label>
            <label className="kd-field">
              What should your bot do?
              <textarea
                required
                rows={4}
                value={editing.prompt}
                onChange={(e) =>
                  setEditing({ ...editing, prompt: e.target.value })
                }
              />
            </label>
            <label className="kd-field">
              Bot
              <select
                value={editing.agentId}
                onChange={(e) =>
                  setEditing({ ...editing, agentId: e.target.value })
                }
              >
                {s.data.agents.map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="kd-form-two">
              <label className="kd-field">
                Schedule
                <select
                  value={editing.schedule}
                  onChange={(e) =>
                    setEditing({ ...editing, schedule: e.target.value })
                  }
                >
                  <option value="0 9 * * 1-5">Every weekday at 09:00</option>
                  <option value="0 8 * * 1-5">Every weekday at 08:00</option>
                  <option value="0 8 * * *">Every day at 08:00</option>
                  <option value="0 10 * * 1">Every Monday at 10:00</option>
                  <option value="0 16 * * 5">Every Friday at 16:00</option>
                  {![
                    "0 9 * * 1-5",
                    "0 8 * * 1-5",
                    "0 8 * * *",
                    "0 10 * * 1",
                    "0 16 * * 5",
                  ].includes(editing.schedule) && (
                    <option value={editing.schedule}>{editing.schedule}</option>
                  )}
                </select>
              </label>
              <label className="kd-field">
                Time zone
                <input
                  required
                  value={editing.timezone}
                  onChange={(e) =>
                    setEditing({ ...editing, timezone: e.target.value })
                  }
                />
              </label>
            </div>
            <label className="kd-check">
              <input
                type="checkbox"
                checked={editing.enabled}
                disabled={!s.capabilities.includes("scheduling")}
                onChange={(e) =>
                  setEditing({ ...editing, enabled: e.target.checked })
                }
              />
              Enable schedule{" "}
              {s.adapter?.mode === "demo" ? "(requires a backend)" : ""}
            </label>
            <div className="kd-dialog-actions">
              {s.data.automations.some((a) => a.id === editing.id) && (
                <button
                  type="button"
                  className="kd-button danger"
                  onClick={async () => {
                    if (await s.remove("automations", editing.id))
                      setEditing(null);
                  }}
                >
                  Delete
                </button>
              )}
              <button className="kd-button primary">
                Save {s.adapter?.mode === "demo" ? "draft" : "automation"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {history && (
        <Dialog
          title={`${history.name} · Run history`}
          onClose={() => setHistory(null)}
        >
          {history.runs.length ? (
            history.runs.map((r) => (
              <div className="kd-run" key={r.id}>
                <strong>{r.status}</strong>
                <time>{new Date(r.startedAt).toLocaleString()}</time>
                <p>{r.summary}</p>
              </div>
            ))
          ) : (
            <Empty
              title="No runs yet"
              description={
                s.adapter?.mode === "demo"
                  ? "Demo schedules do not execute. Your draft is ready for a compatible backend."
                  : "Completed runs will appear here."
              }
            />
          )}
        </Dialog>
      )}
    </div>
  );
}
export function Memories({ s }: { s: WorkspaceState }) {
  return (
    <div className="kd-page">
      <div className="kd-page-head">
        <div>
          <h1>Memory</h1>
          <p>Useful context, with a clear bot owner.</p>
        </div>
      </div>
      <BotMemory s={s} />
    </div>
  );
}
const toolIcons = {
  terminal: Terminal,
  filesystem: HardDrive,
  browser: Globe,
  code: Code2,
  integration: Plug,
};
export function Tools({ s }: { s: WorkspaceState }) {
  return (
    <div className="kd-page">
      <div className="kd-page-head">
        <div>
          <h1>Tools and permissions</h1>
          <p>Choose what your bots can do, and when they should ask.</p>
        </div>
        <ShieldCheck className="kd-heading-icon" size={26} />
      </div>
      <div className="kd-tools-table">
        <div className="kd-tools-table-head">
          <span>Capability</span>
          <span>Status</span>
          <span>Permission</span>
        </div>
        {s.data.tools.map((t: Tool) => {
          const Icon = toolIcons[t.kind];
          return (
            <div className="kd-tool-row" key={t.id}>
              <span className="kd-tool-identity">
                <span>
                  <Icon size={20} />
                </span>
                <span>
                  <strong>{toolName(t.id, t.name)}</strong>
                  <small>
                    {t.description.replace(/\bagent’s\b/g, "bot’s")}
                  </small>
                </span>
              </span>
              <span className="kd-status-label">
                {t.status === "demo" ? "Demo only" : t.status}
              </span>
              <fieldset className="kd-permission-control">
                <legend className="kd-interaction-sr">
                  {toolName(t.id, t.name)} permission
                </legend>
                {(["ask", "allow", "deny"] as const).map((permission) => (
                  <label key={permission}>
                    <input
                      type="radio"
                      name={`permission-${t.id}`}
                      value={permission}
                      checked={t.permission === permission}
                      onChange={() =>
                        void s.save("tools", { ...t, permission })
                      }
                    />
                    <span>
                      {permission === "ask"
                        ? "Ask"
                        : permission === "allow"
                          ? "Allow"
                          : "Deny"}
                    </span>
                  </label>
                ))}
              </fieldset>
            </div>
          );
        })}
      </div>
      <div className="kd-permission-note">
        <ShieldCheck size={19} />
        <div>
          <h3>You’re in control of the next step.</h3>
          <p>
            {s.adapter?.mode === "demo"
              ? "Permissions are saved as demo preferences. This workspace never executes commands, browses the web, or accesses your filesystem."
              : "Your backend must enforce these permissions. Sensitive actions require explicit approval."}
          </p>
        </div>
      </div>
    </div>
  );
}

function scheduleLabel(schedule: string) {
  return (
    (
      {
        "0 9 * * 1-5": "Weekdays at 09:00",
        "0 8 * * 1-5": "Weekdays at 08:00",
        "0 8 * * *": "Every day at 08:00",
        "0 10 * * 1": "Mondays at 10:00",
        "0 16 * * 5": "Fridays at 16:00",
      } as Record<string, string>
    )[schedule] || schedule
  );
}
