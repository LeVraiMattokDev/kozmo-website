"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Search,
  Braces,
  ListTodo,
  FileText,
  Pencil,
  RotateCcw,
  Check,
  Clock,
  PanelRightClose,
  Terminal,
  Folder,
  Globe,
  Brain,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  AgentAvatar,
  Composer,
  CopyButton,
  Dialog,
  Empty,
  toolName,
  formatApprovalPayload,
} from "./components";
import type { ToolActivity, Approval } from "@kozmo/types";
import type { WorkspaceState } from "./useWorkspace";
/** Suggestions that match what the selected agent can actually do. */
function suggestionsFor(tools: string[] = [], kind = "general") {
  const items: { Icon: typeof Globe; label: string; prompt: string }[] = [];
  if (kind === "general")
    items.push({
      Icon: ListTodo,
      label: "Coordinate the team",
      prompt:
        "Plan a project launch. Delegate research to Ada, implementation to Atlas and a launch draft to Muse.",
    });
  if (tools.some((t) => t.startsWith("web_")))
    items.push({
      Icon: Globe,
      label: "Search the web",
      prompt: "Search the web and summarise what’s new about ",
    });
  if (tools.includes("shell_run"))
    items.push({
      Icon: Terminal,
      label: "Check this computer",
      prompt:
        "Run a command to check free disk space and memory on this computer.",
    });
  if (tools.some((t) => t.startsWith("file_")))
    items.push({
      Icon: FileText,
      label: "Read my files",
      prompt:
        "List the files in the workspace and tell me what each one is for.",
    });
  items.push(
    kind === "code"
      ? {
          Icon: Braces,
          label: "Review code",
          prompt:
            "Review this code for bugs and explain what you would change:\n\n",
        }
      : kind === "writing"
        ? {
            Icon: Pencil,
            label: "Improve a draft",
            prompt: "Help me improve this draft while keeping my voice:\n\n",
          }
        : {
            Icon: ListTodo,
            label: "Make a plan",
            prompt: "Help me turn this goal into a practical plan:\n\n",
          },
  );
  return items.slice(0, 4);
}
/** The composer bound to the workspace state, used on the landing and under a conversation. */
export function WorkspaceComposer({
  s,
  onSend,
  hero = false,
}: {
  s: WorkspaceState;
  onSend?: () => void;
  hero?: boolean;
}) {
  const agent = s.data.agents.find((a) => a.id === s.agentId);
  const toolsAvailable =
    s.adapter?.mode === "demo" || s.capabilities.includes("agent-chat");
  return (
    <Composer
      compact={!hero}
      hero={hero}
      value={s.prompt}
      onChange={s.setPrompt}
      onSend={onSend ?? (() => void s.send())}
      busy={s.busy}
      onStop={s.stop}
      agents={s.data.agents.filter((a) => !a.archived)}
      agentId={s.agentId}
      onAgent={(id) => s.newChat(id)}
      attachmentsSupported={
        s.adapter?.mode === "demo" || s.capabilities.includes("attachments")
      }
      model={s.model}
      onModel={s.setModel}
      files={s.files}
      onFiles={s.setFiles}
      mode={s.adapter?.mode || "demo"}
      agentMode={s.agentMode}
      onAgentMode={s.setAgentMode}
      agentTools={toolsAvailable ? (agent?.tools ?? []) : []}
      agentPicker={false}
      models={
        s.adapter?.mode === "demo"
          ? ["demo"]
          : s.data.providers.flatMap((p) => p.models)
      }
    />
  );
}
/** Landing: logo, one large composer, a few suggestions. Shared by Home and an empty conversation. */
function Landing({ s, onSend }: { s: WorkspaceState; onSend: () => void }) {
  const agent = s.data.agents.find((a) => a.id === s.agentId);
  const root = useRef<HTMLDivElement>(null);
  const working = s.data.tasks.filter((task) =>
    ["queued", "running", "awaiting_approval"].includes(task.status),
  );
  const fill = (prompt: string) => {
    s.setPrompt(prompt);
    requestAnimationFrame(() => {
      const area = root.current?.querySelector<HTMLTextAreaElement>(
        ".kd-composer textarea",
      );
      area?.focus();
      area?.setSelectionRange(prompt.length, prompt.length);
    });
  };
  return (
    <div className="kd-landing" ref={root}>
      <div className="kd-landing-bot">
        <AgentAvatar kind={agent?.avatar} id={agent?.id} size={84} />
        <h1>{agent?.name ?? "Kozmo"}</h1>
        <p>
          {agent?.id === "kozmo"
            ? "Tell me the goal. I’ll coordinate your team."
            : agent?.description || "Choose a bot in the sidebar."}
        </p>
        {agent?.id !== "kozmo" && (
          <button className="kd-text-btn" onClick={() => s.newChat("kozmo")}>
            Talk to Kozmo, your chief of staff
          </button>
        )}
      </div>
      <WorkspaceComposer s={s} onSend={onSend} hero />
      <div className="kd-landing-pills">
        {suggestionsFor(agent?.tools, agent?.avatar).map(
          ({ Icon, label, prompt }) => (
            <button key={label} onClick={() => fill(prompt)}>
              <Icon size={15} />
              {label}
            </button>
          ),
        )}
      </div>
      {working.length > 0 && (
        <button className="kd-landing-work" onClick={() => s.setView("Tasks")}>
          <span className="kd-work-indicator" />
          {working.length === 1
            ? "An bot is working"
            : `${working.length} tasks in progress`}
          <ArrowRight size={13} />
        </button>
      )}
      {s.adapter?.mode === "demo" && (
        <p className="kd-landing-note">
          Sample workspace. Responses are scripted.
        </p>
      )}
    </div>
  );
}
export function Home({
  s,
}: {
  s: WorkspaceState;
  onSubscriptions?: () => void;
}) {
  // Home always starts a fresh conversation with the selected agent.
  return (
    <div className="kd-home">
      <Landing
        s={s}
        onSend={() => {
          if (s.prompt.trim()) s.newChat(s.agentId, s.prompt);
        }}
      />
    </div>
  );
}
export function ConversationHistory({
  s,
  onClose,
}: {
  s: WorkspaceState;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const conversations = [...s.data.conversations]
    .filter((c) =>
      `${c.title} ${s.data.agents.find((a) => a.id === c.agentId)?.name || ""}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Dialog title="Conversation history" onClose={onClose}>
      <div className="kd-search-input">
        <Search size={16} />
        <input
          ref={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a conversation or bot"
          aria-label="Search conversation history"
        />
      </div>
      <div className="kd-conversation-list">
        {conversations.map((c) => (
          <div key={c.id}>
            <button
              className="kd-conversation-open"
              onClick={() => {
                s.openChat(c);
                onClose();
              }}
            >
              <AgentAvatar
                kind={s.data.agents.find((a) => a.id === c.agentId)?.avatar}
                id={c.agentId}
                size={32}
              />
              <span>
                <strong>{c.title}</strong>
                <small>
                  {s.data.agents.find((a) => a.id === c.agentId)?.name || "Bot"}{" "}
                  · {c.messages.length} messages
                </small>
              </span>
            </button>
            <button
              className="kd-text-btn"
              aria-label={`${c.pinned ? "Unpin" : "Pin"} ${c.title}`}
              onClick={() =>
                void s.save("conversations", { ...c, pinned: !c.pinned })
              }
            >
              {c.pinned ? "Unpin" : "Pin"}
            </button>
          </div>
        ))}
      </div>
      {!conversations.length && (
        <Empty
          title={query ? "No matching conversations" : "No conversations yet"}
          description={
            query
              ? "Try another name or search by bot."
              : "Your conversations will appear here."
          }
        />
      )}
    </Dialog>
  );
}
function TeamWork({ s }: { s: WorkspaceState }) {
  const roots = s.data.tasks.filter(
    (t) => t.conversationId === s.conversationId,
  );
  const ids = new Set(roots.map((t) => t.id));
  for (let depth = 0; depth < 3; depth++)
    for (const t of s.data.tasks)
      if (t.parentId && ids.has(t.parentId)) ids.add(t.id);
  const tasks = s.data.tasks
    .filter((t) => ids.has(t.id) && t.parentId)
    .slice(-12);
  if (!tasks.length) return null;
  return (
    <section className="kd-team-work" aria-label="Delegated work">
      <h2>
        {s.adapter?.mode === "demo"
          ? "Team progress · Scripted"
          : "Team progress"}
      </h2>
      {tasks.map((t) => {
        const agent = s.data.agents.find((a) => a.id === t.agentId);
        return (
          <div key={t.id} data-status={t.status}>
            <AgentAvatar id={t.agentId} kind={agent?.avatar} size={26} />
            <span className="kd-team-work-copy">
              <strong>{agent?.name || t.agentId}</strong>
              <small>{t.prompt.slice(0, 160)}</small>
            </span>
            <span className="kd-team-work-state">
              {t.status.replaceAll("_", " ")}
            </span>
            {t.pendingApprovalId && t.status === "awaiting_approval" && (
              <button className="kd-button" onClick={() => s.setView("Tasks")}>
                Review action
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}
export function Chats({ s }: { s: WorkspaceState }) {
  const agent = s.data.agents.find((a) => a.id === s.agentId);
  const conversation = s.data.conversations.find(
    (c) => c.id === s.conversationId,
  ) || {
    id: "",
    title: `Chat with ${agent?.name || "your bot"}`,
    agentId: s.agentId,
    model: s.model,
    pinned: false,
    updatedAt: new Date().toISOString(),
    messages: [],
  };
  const bottom = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const positions = s.scrollPositions;
  const [unread, setUnread] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  useEffect(() => {
    const el = scroll.current;
    if (!el) return;
    const saved = positions.current.get(conversation.id);
    el.scrollTop =
      saved ?? (conversation.messages.length ? el.scrollHeight : 0);
    following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setUnread(false);
    return () => {
      positions.current.set(conversation.id, el.scrollTop);
    };
  }, [conversation.id]);
  const lastContent = conversation.messages.at(-1)?.content;
  useEffect(() => {
    const el = scroll.current;
    if (!conversation.messages.length) return;
    if (el && following.current) el.scrollTop = el.scrollHeight;
    else if (s.busy) setUnread(true);
  }, [lastContent, conversation.messages.length, s.busy]);
  useEffect(() => {
    const el = scroll.current;
    if (!el) return;
    const resize = new ResizeObserver(() => {
      if (following.current) el.scrollTop = el.scrollHeight;
      else if (s.busy) setUnread(true);
    });
    for (const child of el.children) resize.observe(child);
    return () => resize.disconnect();
  }, [conversation.id, conversation.messages.length, s.busy]);
  return (
    <div className="kd-chat" data-motion-panel>
      <TeamWork s={s} />
      <div
        className="kd-chat-scroll"
        ref={scroll}
        onScroll={(e) => {
          const el = e.currentTarget;
          following.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          positions.current.set(conversation.id, el.scrollTop);
          if (following.current) setUnread(false);
        }}
      >
        {conversation.messages.length > 0 ? (
          <h1 className="kd-visually-hidden">{conversation.title}</h1>
        ) : (
          <Landing s={s} onSend={() => void s.send()} />
        )}
        {conversation.messages[0] && (
          <time
            className="kd-chat-date"
            dateTime={conversation.messages[0].createdAt}
          >
            {new Date(conversation.messages[0].createdAt).toLocaleString(
              undefined,
              {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              },
            )}
          </time>
        )}
        {conversation.messages.map((m, i) => (
          <article className={`kd-message ${m.role}`} key={m.id}>
            <div className="kd-message-avatar">
              {m.role === "assistant" ? (
                <AgentAvatar
                  kind={
                    s.data.agents.find((a) => a.id === conversation.agentId)
                      ?.avatar
                  }
                  id={conversation.agentId}
                  size={30}
                />
              ) : (
                <span className="kd-user-avatar">You</span>
              )}
            </div>
            <div className="kd-message-body">
              <div className="kd-message-author">
                <strong>
                  {m.role === "user"
                    ? "You"
                    : s.data.agents.find((a) => a.id === conversation.agentId)
                        ?.name || "Kozmo"}
                </strong>
                {m.role === "assistant" && (
                  <span>
                    {s.adapter?.mode === "demo"
                      ? "Demo model"
                      : conversation.model}
                  </span>
                )}
              </div>
              {m.role === "assistant" &&
                (() => {
                  // The live trail for the reply being written; saved actions for earlier replies.
                  const live =
                    i === conversation.messages.length - 1 &&
                    s.activity.length > 0;
                  const items = live ? s.activity : (m.activities ?? []);
                  return items.length > 0 ? (
                    <ActivityTrail s={s} items={items} live={live} />
                  ) : null;
                })()}
              {m.role === "assistant" &&
                !m.content &&
                m.status === "streaming" && (
                  <span className="kd-thinking" aria-label="Bot is working">
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              <div className="kd-markdown">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeHighlight]}
                  components={{
                    pre: ({ children }) => (
                      <div className="kd-code-block">
                        <pre>{children}</pre>
                        <CopyButton
                          text={extractText(children)}
                          label="Copy code"
                        />
                      </div>
                    ),
                    a: ({ children, href }) => (
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        {children}
                      </a>
                    ),
                  }}
                >
                  {m.content ||
                    (m.status === "streaming" ? "" : "No response text.")}
                </ReactMarkdown>
              </div>
              {m.attachments?.map((f) => (
                <span className="kd-message-file" key={f.id}>
                  <FileText size={13} />
                  {f.name}
                </span>
              ))}
              {m.status === "failed" && (
                <small className="kd-error-text">
                  Response failed. Retry below.
                </small>
              )}
              {m.status === "cancelled" && (
                <small className="kd-muted">Response stopped</small>
              )}
              {!(m.status === "streaming" && !m.content) && (
                <div className="kd-message-actions">
                  <CopyButton text={m.content} />
                  {m.role === "user" && !s.busy && (
                    <button
                      className="kd-icon-btn"
                      aria-label="Edit message"
                      onClick={() => {
                        setEditing(m.id);
                        setEditText(m.content);
                      }}
                    >
                      <Pencil size={13} />
                    </button>
                  )}
                  {m.role === "assistant" &&
                    i === conversation.messages.length - 1 &&
                    !s.busy && (
                      <button
                        className="kd-message-action"
                        onClick={() => {
                          const last = conversation.messages
                            .filter((x) => x.role === "user")
                            .at(-1);
                          if (last) void s.send(last.content, true);
                        }}
                      >
                        <RotateCcw size={12} />
                        Retry
                      </button>
                    )}
                </div>
              )}
            </div>
          </article>
        ))}
        <div ref={bottom} />
      </div>
      {unread && (
        <button
          className="kd-new-output kd-button"
          onClick={() => {
            following.current = true;
            if (scroll.current)
              scroll.current.scrollTop = scroll.current.scrollHeight;
            setUnread(false);
          }}
        >
          New output ↓
        </button>
      )}
      {conversation.messages.length > 0 && (
        <div className="kd-chat-composer">
          {s.busy && (
            <div className="kd-live-status">
              <AgentAvatar kind={agent?.avatar} id={agent?.id} size={20} />
              {s.progress.startsWith("Waiting for ") &&
              s.progress !== "Waiting for your approval"
                ? "Thinking"
                : s.progress}
            </div>
          )}
          <WorkspaceComposer s={s} />
          <p className="kd-composer-note">
            {s.adapter?.mode === "demo"
              ? "Demo responses are scripted. No AI provider is connected."
              : "Bots can make mistakes. Check important answers."}
          </p>
        </div>
      )}
      {editing && (
        <Dialog title="Edit message" onClose={() => setEditing(null)}>
          <label className="kd-field">
            Message
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={5}
            />
          </label>
          <p className="kd-muted">
            This edits the saved message. Use Retry on the latest response to
            regenerate it.
          </p>
          <div className="kd-dialog-actions">
            <button className="kd-button" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button
              className="kd-button primary"
              disabled={!editText.trim()}
              onClick={async () => {
                if (
                  await s.save("conversations", {
                    ...conversation,
                    updatedAt: new Date().toISOString(),
                    messages: conversation.messages.map((m) =>
                      m.id === editing ? { ...m, content: editText } : m,
                    ),
                  })
                )
                  setEditing(null);
              }}
            >
              Save message
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
const toolLabels: Record<string, [string, string]> = {
  browser: ["Used the browser", "Using the browser"],
  web_search: ["Searched the web", "Searching the web"],
  web_fetch: ["Read a page", "Reading a page"],
  shell_run: ["Ran a command", "Running a command"],
  file_read: ["Read a file", "Reading a file"],
  file_write: ["Wrote a file", "Writing a file"],
  file_list: ["Listed a folder", "Listing a folder"],
  text_search: ["Searched a file", "Searching a file"],
  memory_search: ["Checked memory", "Checking memory"],
  memory_save: ["Saved a memory", "Saving a memory"],
  browser_navigate: ["Opened a website", "Opening a website"],
  browser_read: ["Read the browser", "Reading the browser"],
  browser_click: ["Clicked a page", "Clicking a page"],
  browser_type: ["Typed into a page", "Typing into a page"],
  browser_key: ["Pressed a browser key", "Using a browser key"],
  browser_scroll: ["Scrolled the page", "Scrolling the page"],
  delegate_task: ["Delegated a task", "Delegating a task"],
};
function ActivityTrail({
  s,
  items,
  live,
}: {
  s: WorkspaceState;
  items: ToolActivity[];
  live: boolean;
}) {
  return (
    <ol className="kd-trail" aria-label="Bot actions">
      {items.map((t) => {
        const [done, doing] = toolLabels[t.name] ?? [t.name, t.name];
        const Icon =
          t.name === "browser" || t.name.startsWith("web_")
            ? Globe
            : t.name === "shell_run"
              ? Terminal
              : t.name.startsWith("memory_")
                ? Brain
                : FileText;
        const asks: Record<string, string> = {
          browser: "Wants to use the browser",
          shell_run: "Wants to run a command",
          file_write: "Wants to write a file",
          web_fetch: "Wants to open a private address",
          memory_save: "Wants to save a memory",
        };
        const status =
          !live && !["completed", "failed"].includes(t.status)
            ? "failed"
            : t.status;
        const label =
          status === "completed"
            ? done
            : status === "failed"
              ? `${doing}, stopped`
              : status === "approval_required"
                ? (asks[t.name] ?? "Needs your approval")
                : doing;
        return (
          <li key={t.id} className="kd-trail-step" data-status={status}>
            <span className="kd-trail-icon" aria-hidden="true">
              <Icon size={13} />
            </span>
            <span className="kd-trail-text">
              <strong>
                {s.adapter?.mode === "demo" ? `Scripted: ${label}` : label}
              </strong>
              {t.description && t.description !== "." && (
                <code>
                  {t.description.replace("Agent-scoped memory", "Bot memory")}
                </code>
              )}
            </span>
            {live && t.status === "approval_required" && t.approvalId && (
              <ApprovalActions s={s} activity={t} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
function ApprovalActions({
  s,
  activity,
}: {
  s: WorkspaceState;
  activity: ToolActivity;
}) {
  const [request, setRequest] = useState<Approval | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const taskId = s.data.tasks.find(
    (task) => task.pendingApprovalId === activity.approvalId,
  )?.id;
  useEffect(() => {
    if (!taskId || !s.adapter?.watchTask) return;
    const abort = new AbortController();
    setError("");
    void (async () => {
      try {
        for await (const event of s.adapter!.watchTask!(taskId, abort.signal)) {
          if (abort.signal.aborted) break;
          if (
            event.type === "approval" &&
            event.approval.id === activity.approvalId
          ) {
            setRequest(event.approval);
            return;
          }
        }
        if (!abort.signal.aborted)
          setError(
            "This request is no longer pending. Reopen the task to see its status.",
          );
      } catch {
        if (!abort.signal.aborted)
          setError("Could not load the exact request. Retry to review it.");
      }
    })();
    return () => abort.abort();
  }, [taskId, activity.approvalId, s.adapter, revision]);
  const demo = s.adapter?.mode === "demo";
  return (
    <div className="kd-inline-approval">
      <div>
        <strong>{toolName(activity.name)}</strong>
        {demo ? (
          <p>Demo request. No action will run.</p>
        ) : request ? (
          <pre className="kd-approval-payload">
            {formatApprovalPayload(request.payload)}
          </pre>
        ) : (
          <p role="status">{error || "Loading the exact request…"}</p>
        )}
        {error && (
          <button
            className="kd-text-btn"
            onClick={() => setRevision((n) => n + 1)}
          >
            Retry request
          </button>
        )}
      </div>
      <div className="kd-trail-actions">
        <button
          className="kd-button"
          onClick={() => void s.approve(activity.approvalId!, false)}
        >
          Decline
        </button>
        <button
          className="kd-button primary"
          disabled={!demo && request?.status !== "pending"}
          onClick={() => void s.approve(activity.approvalId!, true)}
        >
          Approve once
        </button>
      </div>
    </div>
  );
}
function extractText(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node))
    return extractText(node.props.children);
  return "";
}
export function ContextPanel({
  s,
  onClose,
}: {
  s: WorkspaceState;
  onClose: () => void;
}) {
  return (
    <aside className="kd-context">
      <div className="kd-context-head">
        <h3>Activity</h3>
        <button
          className="kd-icon-btn"
          aria-label="Close activity panel"
          onClick={onClose}
        >
          <PanelRightClose size={17} />
        </button>
      </div>
      <div className="kd-context-state">
        <span className={s.busy ? "kd-pulse" : "kd-status-dot"} />
        {s.busy ? "Bot working" : s.progress || "Ready when you are"}
      </div>
      <div className="kd-activity-list">
        {s.activity.length === 0 ? (
          <p>
            Tool activity and task progress will appear here during a
            conversation.
          </p>
        ) : (
          s.activity.map((t) => (
            <div className="kd-activity" key={t.id}>
              <div>
                {t.status === "completed" ? (
                  <Check size={15} />
                ) : t.status === "running" ? (
                  <Clock size={15} />
                ) : (
                  <Terminal size={15} />
                )}
                <strong>{toolName(t.name)}</strong>
              </div>
              <small>{t.status.replaceAll("_", " ")}</small>
              <p>
                {t.description.replace("Agent-scoped memory", "Bot memory")}
              </p>
              {t.status === "approval_required" && t.approvalId && (
                <ApprovalActions s={s} activity={t} />
              )}
            </div>
          ))
        )}
      </div>
      <div className="kd-context-files">
        <h3>
          <Folder size={14} /> Files
        </h3>
        {s.files.length ? (
          s.files.map((f) => <p key={f.name}>{f.name}</p>)
        ) : (
          <p>No files in this context.</p>
        )}
      </div>
      <p className="kd-browser-explanation">
        Browser sessions require the desktop app and are unavailable in this
        demo.
      </p>
      <div className="kd-runtime">
        <span>Runtime</span>
        <strong>
          {s.adapter?.mode === "demo" ? "Isolated demo" : "Kozmo Core"}
        </strong>
        <small>
          {s.adapter?.mode === "demo"
            ? "No commands are executed."
            : "Connected backend controls execution."}
        </small>
      </div>
    </aside>
  );
}
