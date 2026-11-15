"use client";
import { useState, useEffect, useRef } from "react";
import {
  Plus,
  MoreHorizontal,
  Copy,
  Archive,
  ArrowUp,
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
  SquareTerminal,
  FileText,
  Brain,
  Laptop,
  Server,
} from "lucide-react";
import type { Agent, Automation, Memory, Project, Tool } from "@kozmo/types";
import type { WorkspaceState } from "./useWorkspace";
import { AvatarEditor } from "./AvatarEditor";
import { AgentAvatar, Dialog, Empty, toolName } from "./components";
const id = () => crypto.randomUUID();
export function Agents({ s }: { s: WorkspaceState }) {
  const [editing, setEditing] = useState<Agent | null>(null);
  const [filter, setFilter] = useState("");
  useEffect(() => {
    const dismiss = (event: PointerEvent | KeyboardEvent) => {
      document
        .querySelectorAll<HTMLDetailsElement>(".kd-agent-extra-actions[open]")
        .forEach((menu) => {
          if (
            event instanceof KeyboardEvent
              ? event.key === "Escape"
              : !menu.contains(event.target as Node)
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
  const [search, setSearch] = useState("");
  const blank = (): Agent => ({
    id: id(),
    name: "",
    description: "",
    avatar: "general",
    model:
      s.adapter?.mode === "demo"
        ? "demo"
        : s.model ||
          s.data.providers.flatMap((provider) => provider.models)[0] ||
          "",
    instructions: "",
    tools: [],
    permissions: "ask",
    memoryEnabled:
      s.adapter?.mode === "demo" || s.capabilities.includes("memory"),
    favorite: false,
  });
  useEffect(() => {
    if (s.creatingAgent) {
      setEditing(blank());
      s.setCreatingAgent(false);
    }
  }, [s.creatingAgent]);
  return (
    <div className="kd-page">
      <div className="kd-page-head">
        <div>
          <h1>Your bots</h1>
          <p>
            Give each bot a job, a model, its own memory and only the tools it
            needs.
          </p>
        </div>
        <button
          className="kd-button primary"
          onClick={() => setEditing(blank())}
        >
          <Plus size={15} />
          New bot
        </button>
      </div>
      <div className="kd-search-input kd-gallery-search">
        <Search size={16} />
        <input
          aria-label="Search bots"
          placeholder="Search bots…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="kd-filter-tabs">
        <button
          className={!filter ? "active" : ""}
          onClick={() => setFilter("")}
        >
          All bots{" "}
          <span>{s.data.agents.filter((a) => !a.archived).length}</span>
        </button>
        <button
          className={filter === "favorites" ? "active" : ""}
          onClick={() => setFilter("favorites")}
        >
          Favorites
        </button>
        <button
          className={filter === "archived" ? "active" : ""}
          onClick={() => setFilter("archived")}
        >
          Archived
        </button>
      </div>
      <div className="kd-agents-grid">
        {s.data.agents
          .filter(
            (a) =>
              (filter === "archived" ? a.archived : !a.archived) &&
              (filter !== "favorites" || a.favorite) &&
              `${a.name} ${a.description}`
                .toLowerCase()
                .includes(search.toLowerCase()),
          )
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((a) => (
            <article className="kd-agent-card" key={a.id}>
              <div className="kd-agent-card-top">
                <AgentAvatar kind={a.avatar} id={a.id} size={46} />
                <button
                  className={`kd-icon-btn ${a.favorite ? "is-pinned" : ""}`}
                  aria-label={`${a.favorite ? "Unfavorite" : "Favorite"} ${a.name}`}
                  aria-pressed={!!a.favorite}
                  onClick={() =>
                    void s.save("agents", { ...a, favorite: !a.favorite })
                  }
                >
                  <Star size={16} fill={a.favorite ? "currentColor" : "none"} />
                </button>
              </div>
              <h2>{a.name}</h2>
              <p>{a.description}</p>
              <div className="kd-agent-meta">
                <span>{a.model === "demo" ? "Demo model" : a.model}</span>
                <span>{a.memoryEnabled ? "Memory on" : "Memory off"}</span>
              </div>
              <div className="kd-agent-card-actions">
                <button onClick={() => s.openAgent(a.id)}>
                  Open conversation <ArrowUpRight size={15} />
                </button>
                <button
                  className="kd-icon-btn"
                  aria-label={`Edit ${a.name}`}
                  onClick={() => setEditing(a)}
                >
                  <Pencil size={14} />
                </button>
              </div>
              <details
                className="kd-agent-extra-actions"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("button"))
                    e.currentTarget.open = false;
                }}
              >
                <summary
                  className="kd-icon-btn"
                  aria-label={`More actions for ${a.name}`}
                >
                  <MoreHorizontal size={18} />
                </summary>
                <div className="kd-agent-menu">
                  <button
                    className="kd-text-btn"
                    onClick={() =>
                      void s.save("agents", {
                        ...a,
                        id: id(),
                        name: `${a.name} copy`,
                        favorite: false,
                      })
                    }
                  >
                    <Copy size={14} /> Duplicate
                  </button>
                  <button
                    className="kd-text-btn"
                    onClick={() =>
                      void s.save("agents", { ...a, archived: !a.archived })
                    }
                  >
                    <Archive size={14} /> {a.archived ? "Restore" : "Archive"}
                  </button>
                  <button
                    className="kd-text-btn"
                    onClick={async () => {
                      const sorted = [...s.data.agents].sort(
                        (a, b) => (a.order ?? 0) - (b.order ?? 0),
                      );
                      const index = sorted.findIndex((x) => x.id === a.id);
                      if (index > 0) {
                        [sorted[index - 1], sorted[index]] = [
                          sorted[index],
                          sorted[index - 1],
                        ];
                        for (let n = 0; n < sorted.length; n++)
                          await s.save("agents", { ...sorted[n], order: n });
                      }
                    }}
                    disabled={
                      a.id ===
                      [...s.data.agents].sort(
                        (a, b) => (a.order ?? 0) - (b.order ?? 0),
                      )[0]?.id
                    }
                    aria-label={`Move ${a.name} earlier`}
                  >
                    <ArrowUp size={14} /> Move earlier
                  </button>
                </div>
              </details>
            </article>
          ))}
        <button className="kd-agent-create" onClick={() => setEditing(blank())}>
          <span>
            <Plus size={24} />
          </span>
          <strong>Make it your own</strong>
          <p>Build a bot around the way you work.</p>
        </button>
      </div>
      {editing && (
        <Dialog
          title={
            s.data.agents.some((a) => a.id === editing.id)
              ? "Edit bot"
              : "Create a bot"
          }
          onClose={() => setEditing(null)}
          wide
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await s.save("agents", editing)) {
                setEditing(null);
                s.setNotice("Bot saved");
              }
            }}
          >
            <label className="kd-field">
              Name
              <input
                required
                autoFocus
                maxLength={48}
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
                placeholder="A name for your new collaborator"
              />
            </label>
            <AvatarEditor agent={editing} onChange={setEditing} />
            <label className="kd-field">
              Description
              <input
                required
                maxLength={160}
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                placeholder="What does this bot do best?"
              />
            </label>
            <label className="kd-field">
              Instructions
              <textarea
                rows={4}
                value={editing.instructions}
                onChange={(e) =>
                  setEditing({ ...editing, instructions: e.target.value })
                }
                placeholder="Describe its role, how it should work, and what matters to you."
              />
            </label>
            <Capabilities s={s} editing={editing} setEditing={setEditing} />
            <details className="kd-agent-advanced">
              <summary>Advanced settings</summary>
              <label className="kd-field">
                Personality
                <textarea
                  rows={3}
                  value={editing.personality || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, personality: e.target.value })
                  }
                  placeholder="Tone and working style"
                />
              </label>
              <div className="kd-form-two">
                <label className="kd-field">
                  Temperature
                  <input
                    type="number"
                    min="0"
                    max="2"
                    step="0.1"
                    value={editing.generation?.temperature ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        generation: {
                          ...editing.generation,
                          temperature:
                            e.target.value === ""
                              ? undefined
                              : Number(e.target.value),
                        },
                      })
                    }
                  />
                </label>
                <label className="kd-field">
                  Maximum output tokens
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={editing.generation?.maxOutputTokens ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        generation: {
                          ...editing.generation,
                          maxOutputTokens:
                            e.target.value === ""
                              ? undefined
                              : Number(e.target.value),
                        },
                      })
                    }
                  />
                </label>
              </div>
              <div className="kd-form-two">
                <label className="kd-field">
                  Model
                  {s.capabilities.includes("subscriptions") ? (
                    <select
                      value={editing.model}
                      onChange={(event) =>
                        setEditing({ ...editing, model: event.target.value })
                      }
                      required
                    >
                      <option value="">Choose an account</option>
                      {s.data.providers.flatMap((provider) =>
                        provider.models.map((model) => (
                          <option key={model} value={model}>
                            {provider.name} · {model}
                          </option>
                        )),
                      )}
                    </select>
                  ) : (
                    <input
                      value={editing.model}
                      onChange={(e) =>
                        setEditing({ ...editing, model: e.target.value })
                      }
                      required
                    />
                  )}
                </label>
                <label className="kd-field">
                  Sensitive actions
                  <select
                    value={editing.permissions}
                    disabled={
                      s.adapter?.mode === "remote" &&
                      !s.capabilities.includes("tools")
                    }
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        permissions: e.target.value as Agent["permissions"],
                      })
                    }
                  >
                    <option value="ask">Ask before risky actions</option>
                    <option value="allow">Follow tool policies only</option>
                    <option value="deny">Never use tools</option>
                  </select>
                </label>
              </div>
              <fieldset className="kd-fieldset">
                <legend>Delegation</legend>
                <label className="kd-check">
                  <input
                    type="checkbox"
                    checked={editing.delegation?.enabled ?? false}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        delegation: {
                          ...editing.delegation,
                          enabled: e.target.checked,
                          agentIds: editing.delegation?.agentIds || [],
                        },
                      })
                    }
                  />
                  Allow delegation to selected bots
                </label>
                {editing.delegation?.enabled &&
                  s.data.agents
                    .filter((a) => a.id !== editing.id && !a.archived)
                    .map((a) => (
                      <label className="kd-check" key={a.id}>
                        <input
                          type="checkbox"
                          checked={
                            editing.delegation?.agentIds.includes(a.id) ?? false
                          }
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              delegation: {
                                ...editing.delegation!,
                                agentIds: e.target.checked
                                  ? [...editing.delegation!.agentIds, a.id]
                                  : editing.delegation!.agentIds.filter(
                                      (id) => id !== a.id,
                                    ),
                              },
                            })
                          }
                        />
                        {a.name}
                      </label>
                    ))}
              </fieldset>
              {editing.delegation?.enabled && (
                <div className="kd-form-two">
                  <label className="kd-field">
                    Maximum delegation depth
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={editing.delegation.maxDepth ?? 2}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          delegation: {
                            ...editing.delegation!,
                            maxDepth: Number(e.target.value),
                          },
                        })
                      }
                    />
                  </label>
                  <label className="kd-field">
                    Maximum steps
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={editing.delegation.maxSteps ?? 8}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          delegation: {
                            ...editing.delegation!,
                            maxSteps: Number(e.target.value),
                          },
                        })
                      }
                    />
                  </label>
                </div>
              )}
            </details>
            <div className="kd-dialog-actions">
              {s.data.agents.some((a) => a.id === editing.id) && (
                <button
                  type="button"
                  className="kd-button danger"
                  onClick={async () => {
                    if (await s.remove("agents", editing.id)) setEditing(null);
                  }}
                >
                  Delete bot
                </button>
              )}
              <button
                type="button"
                className="kd-button"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button className="kd-button primary" type="submit">
                Save bot
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}

const capabilityGroups: {
  id: string;
  title: string;
  text: string;
  tools: string[];
  icon: typeof Globe;
}[] = [
  {
    id: "web",
    title: "Web browsing",
    text: "Search the web and read pages. Private network addresses ask first.",
    tools: ["web_search", "web_fetch"],
    icon: Globe,
  },
  {
    id: "terminal",
    title: "Terminal",
    text: "Run commands on this computer or a server. Every command asks first unless you change the tool policy.",
    tools: ["shell_run"],
    icon: SquareTerminal,
  },
  {
    id: "files",
    title: "Workspace files",
    text: "Read, list and search files in the Core workspace.",
    tools: ["file_read", "file_list", "text_search"],
    icon: FileText,
  },
];
function Capabilities({
  s,
  editing,
  setEditing,
}: {
  s: WorkspaceState;
  editing: Agent;
  setEditing: (agent: Agent) => void;
}) {
  const available = new Set(s.data.tools.map((t) => t.id));
  const toolsOff =
    s.adapter?.mode === "remote" && !s.capabilities.includes("tools");
  const memoryOff =
    s.adapter?.mode === "remote" && !s.capabilities.includes("memory");
  const ssh = s.adapter?.mode === "demo" || s.capabilities.includes("ssh");
  const toggle = (tools: string[], on: boolean) =>
    setEditing({
      ...editing,
      tools: on
        ? [
            ...new Set([
              ...editing.tools,
              ...tools.filter((t) => available.has(t)),
            ]),
          ]
        : editing.tools.filter(
            (t) =>
              !tools.includes(t) &&
              !(tools.includes("file_read") && t === "file_write"),
          ),
    });
  const target = editing.target ?? { kind: "local" as const };
  return (
    <fieldset className="kd-capabilities">
      <legend>Capabilities</legend>
      {s.adapter?.mode === "demo" && (
        <p className="kd-muted">
          These are saved demo settings. No tools or commands run here, and live
          browser sessions require the desktop app.
        </p>
      )}
      {toolsOff && (
        <p className="kd-muted">This connection does not run bot tools.</p>
      )}
      <div className="kd-capability-grid">
        <label className="kd-capability" data-on={editing.memoryEnabled}>
          <input
            type="checkbox"
            checked={editing.memoryEnabled}
            disabled={memoryOff}
            onChange={(e) =>
              setEditing({ ...editing, memoryEnabled: e.target.checked })
            }
          />
          <span className="kd-capability-icon" aria-hidden="true">
            <Brain size={16} />
          </span>
          <strong>Memory</strong>
          <small>
            {memoryOff
              ? "Not available on this connection."
              : "Remembers what you approve. You can edit it in Memory."}
          </small>
        </label>
        {capabilityGroups
          .filter((group) => group.tools.some((t) => available.has(t)))
          .map((group) => {
            const on = group.tools.some((t) => editing.tools.includes(t));
            const Icon = group.icon;
            return (
              <label className="kd-capability" data-on={on} key={group.id}>
                <input
                  type="checkbox"
                  checked={on}
                  disabled={toolsOff}
                  onChange={(e) => toggle(group.tools, e.target.checked)}
                />
                <span className="kd-capability-icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
                <strong>{group.title}</strong>
                <small>{group.text}</small>
              </label>
            );
          })}
      </div>
      {available.has("file_write") && editing.tools.includes("file_read") && (
        <label className="kd-check">
          <input
            type="checkbox"
            checked={editing.tools.includes("file_write")}
            onChange={(e) =>
              setEditing({
                ...editing,
                tools: e.target.checked
                  ? [...editing.tools, "file_write"]
                  : editing.tools.filter((t) => t !== "file_write"),
              })
            }
          />
          Can create and edit files (asks first)
        </label>
      )}
      {editing.tools.includes("shell_run") && (
        <div className="kd-target">
          <span className="kd-target-label">Commands run on</span>
          <div
            className="kd-segmented"
            role="group"
            aria-label="Where commands run"
          >
            <button
              type="button"
              aria-pressed={target.kind === "local"}
              onClick={() =>
                setEditing({ ...editing, target: { kind: "local" } })
              }
            >
              <Laptop size={14} />
              This computer
            </button>
            <button
              type="button"
              aria-pressed={target.kind === "ssh"}
              disabled={!ssh}
              onClick={() =>
                setEditing({
                  ...editing,
                  target: {
                    kind: "ssh",
                    host: target.kind === "ssh" ? target.host : "",
                    user: target.kind === "ssh" ? target.user : undefined,
                  },
                })
              }
            >
              <Server size={14} />
              Server or VPS (SSH)
            </button>
          </div>
          {target.kind === "ssh" && (
            <div className="kd-target-fields">
              <label className="kd-field">
                Host
                <input
                  required
                  value={target.host}
                  placeholder="vps.example.com"
                  pattern="[A-Za-z0-9][A-Za-z0-9.\-]*"
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      target: { ...target, host: e.target.value.trim() },
                    })
                  }
                />
              </label>
              <label className="kd-field">
                User
                <input
                  value={target.user ?? ""}
                  placeholder="deploy"
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      target: {
                        ...target,
                        user: e.target.value.trim() || undefined,
                      },
                    })
                  }
                />
              </label>
              <label className="kd-field">
                Port
                <input
                  type="number"
                  min={1}
                  max={65535}
                  value={target.port ?? 22}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      target: {
                        ...target,
                        port: Number(e.target.value) || undefined,
                      },
                    })
                  }
                />
              </label>
              <label className="kd-field">
                Folder
                <input
                  value={target.directory ?? ""}
                  placeholder="~/apps"
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      target: {
                        ...target,
                        directory: e.target.value || undefined,
                      },
                    })
                  }
                />
              </label>
              <p className="kd-muted">
                Core connects with your existing SSH keys or agent, without
                prompts. Add the server to <code>~/.ssh/config</code> or load
                its key first.
              </p>
            </div>
          )}
        </div>
      )}
    </fieldset>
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
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Memory | null>(null);
  const memories = s.data.memory.filter((m) =>
    `${m.title} ${m.content}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="kd-page">
      <div className="kd-page-head">
        <div>
          <h1>Saved notes</h1>
          <p>Search, edit, or delete the notes stored in this workspace.</p>
        </div>
        <button
          className="kd-button primary"
          onClick={() =>
            setEditing({
              id: id(),
              title: "",
              content: "",
              category: "context",
              updatedAt: new Date().toISOString(),
            })
          }
        >
          <Plus size={15} />
          Add memory
        </button>
      </div>
      <div className="kd-search-input kd-memory-search">
        <Search size={16} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search memories"
          placeholder="Search memories…"
        />
        <small>{memories.length} entries</small>
      </div>
      <div className="kd-memory-list">
        {memories.map((m) => (
          <article key={m.id}>
            <span className="kd-memory-category">{m.category}</span>
            <div>
              <h2>{m.title}</h2>
              <p>{m.content}</p>
            </div>
            <button
              className="kd-icon-btn"
              aria-label={`Edit ${m.title}`}
              onClick={() => setEditing(m)}
            >
              <Pencil size={15} />
            </button>
          </article>
        ))}
      </div>
      {!memories.length && (
        <Empty
          title="Nothing here yet"
          description="Add useful preferences or context that you want your bots to keep."
        />
      )}
      {editing && (
        <Dialog title="Memory" onClose={() => setEditing(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await s.save("memory", {
                  ...editing,
                  updatedAt: new Date().toISOString(),
                })
              )
                setEditing(null);
            }}
          >
            <label className="kd-field">
              Title
              <input
                value={editing.title}
                required
                onChange={(e) =>
                  setEditing({ ...editing, title: e.target.value })
                }
              />
            </label>
            <label className="kd-field">
              Context
              <textarea
                value={editing.content}
                rows={5}
                required
                onChange={(e) =>
                  setEditing({ ...editing, content: e.target.value })
                }
              />
            </label>
            <label className="kd-field">
              Category
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: e.target.value as Memory["category"],
                  })
                }
              >
                <option value="context">Context</option>
                <option value="preference">Preference</option>
                <option value="project">Project</option>
              </select>
            </label>
            <div className="kd-dialog-actions">
              {s.data.memory.some((m) => m.id === editing.id) && (
                <button
                  className="kd-button danger"
                  type="button"
                  onClick={async () => {
                    if (await s.remove("memory", editing.id)) setEditing(null);
                  }}
                >
                  Delete memory
                </button>
              )}
              <button className="kd-button primary">Save memory</button>
            </div>
          </form>
        </Dialog>
      )}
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
