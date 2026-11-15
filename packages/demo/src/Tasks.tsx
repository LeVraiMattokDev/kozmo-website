"use client";
import { memo, useDeferredValue, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./tasks.css";
import {
  Plus,
  ChevronDown,
  Square,
  RotateCcw,
  Trash2,
  X,
  Check,
  Clock,
  AlertCircle,
  Wrench,
} from "lucide-react";
import type { TaskRun, ToolActivity, Approval } from "@kozmo/types";
import type { WorkspaceState } from "./useWorkspace";
import {
  AgentAvatar,
  CopyButton,
  Dialog,
  Empty,
  toolName,
  formatApprovalPayload,
} from "./components";

const active = (task: TaskRun) =>
  ["queued", "running", "awaiting_approval"].includes(task.status);
const statusLabel: Record<TaskRun["status"], string> = {
  queued: "Queued",
  running: "Running",
  awaiting_approval: "Needs approval",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
  interrupted: "Interrupted",
};
const formatTime = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const TaskOutput = memo(function TaskOutput({ output }: { output: string }) {
  return (
    <div className="kd-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {output}
      </ReactMarkdown>
    </div>
  );
});
type TaskFilter = "all" | "active" | "attention" | "completed";
const matchesFilter = (task: TaskRun, filter: TaskFilter) =>
  filter === "all" ||
  (filter === "active"
    ? active(task)
    : filter === "attention"
      ? ["awaiting_approval", "failed", "interrupted"].includes(task.status)
      : task.status === "completed");
export function Tasks({ s }: { s: WorkspaceState }) {
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [creating, setCreating] = useState(false);
  const [agentId, setAgentId] = useState(s.agentId);
  const [model, setModel] = useState("");
  const [deleting, setDeleting] = useState<TaskRun | null>(null);
  const [prompt, setPrompt] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [live, setLive] = useState<TaskRun | null>(null);
  const [approval, setApproval] = useState<Approval | null>(null);
  const [tools, setTools] = useState<ToolActivity[]>([]);
  const supported =
    !!s.adapter && s.capabilities.includes("tasks") && !!s.adapter.startTask;
  const models =
    s.adapter?.mode === "demo"
      ? ["demo"]
      : [
          ...new Set(
            s.data.providers
              .filter((provider) => provider.configured)
              .flatMap((provider) => provider.models),
          ),
        ];
  const defaultModel = (id: string) => {
    const saved = s.data.agents.find((agent) => agent.id === id)?.model;
    return saved && models.includes(saved)
      ? saved
      : models.includes(s.model)
        ? s.model
        : "";
  };
  const canDelete = (item: TaskRun) =>
    !active(item) && !s.data.tasks.some((child) => child.parentId === item.id);
  const task =
    live?.id === selected ? live : s.data.tasks.find((t) => t.id === selected);
  const deferredTask = useDeferredValue(task);
  const deferredOutput =
    deferredTask?.id === task?.id
      ? (deferredTask?.output ?? "")
      : (task?.output ?? "");
  const runs = s.data.tasks.map((saved) =>
    live?.id === saved.id ? live : saved,
  );
  const activities = live?.id === selected ? tools : (task?.activities ?? []);
  const approvalReady =
    approval?.id === task?.pendingApprovalId && approval?.status === "pending";
  useEffect(() => {
    setLive(null);
    setTools([]);
    setApproval(null);
    if (!selected || !s.adapter?.watchTask) return;
    const abort = new AbortController();
    void (async () => {
      try {
        for await (const event of s.adapter!.watchTask!(
          selected,
          abort.signal,
        )) {
          if (abort.signal.aborted) break;
          if (event.type === "task") {
            setLive(event.task);
            setTools(event.task.activities ?? []);
          }
          if (event.type === "delta")
            setLive((current) =>
              current
                ? { ...current, output: current.output + event.text }
                : current,
            );
          if (event.type === "approval") setApproval(event.approval);
          if (event.type === "tool")
            setTools((current) =>
              current.some((t) => t.id === event.activity.id)
                ? current.map((t) =>
                    t.id === event.activity.id ? event.activity : t,
                  )
                : [...current, event.activity],
            );
        }
      } catch (error) {
        if (!abort.signal.aborted)
          s.setError(
            error instanceof Error
              ? error.message
              : "Task updates disconnected. Reopen the task to reconnect.",
          );
      }
    })();
    return () => abort.abort();
  }, [selected, s.adapter]);
  useEffect(() => {
    if (!selected) return;
    const frame = requestAnimationFrame(() => {
      const row = [
        ...document.querySelectorAll<HTMLElement>(".kd-supervised-task"),
      ]
        .find((element) => element.dataset.runId === selected)
        ?.querySelector(".kd-supervised-row");
      row?.scrollIntoView({ block: "nearest", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [selected]);
  const action = async (task: TaskRun, retry: boolean) => {
    try {
      if (retry) {
        const result = await s.adapter?.retryTask?.(task.id);
        if (result) {
          setSelected(result.id);
          setFilter("all");
        }
      } else await s.adapter?.cancelTask?.(task.id);
      await s.refresh();
    } catch (error) {
      s.setError(
        error instanceof Error ? error.message : "Task action failed.",
      );
    }
  };
  const detail = task && (
    <section className="kd-task-detail" aria-label="Task details">
      <div className="kd-task-detail-head">
        <h2>Task details</h2>
        <button
          className="kd-icon-btn"
          aria-label="Close task details"
          onClick={() => setSelected(null)}
        >
          <X size={16} />
        </button>
      </div>
      <p className="kd-task-full-prompt">{task.prompt}</p>
      <dl className="kd-task-facts">
        <div>
          <dt>Model</dt>
          <dd>{task.model}</dd>
        </div>
        <div>
          <dt>Created</dt>
          <dd>
            <time dateTime={task.createdAt}>{formatTime(task.createdAt)}</time>
          </dd>
        </div>
        <div>
          <dt>Last update</dt>
          <dd>
            <time dateTime={task.updatedAt}>{formatTime(task.updatedAt)}</time>
          </dd>
        </div>
      </dl>
      {task.pendingApprovalId && task.status === "awaiting_approval" && (
        <div className="kd-task-approval">
          <div>
            <h3>
              {approvalReady
                ? `Allow this bot to ${toolName(approval.tool).toLowerCase()}?`
                : "Waiting for approval details"}
            </h3>
            <p>
              Review the requested action before allowing this run to continue.
            </p>
            {approvalReady ? (
              <pre className="kd-approval-payload">
                {formatApprovalPayload(approval.payload)}
              </pre>
            ) : (
              <p className="kd-muted">
                The exact request will appear when the task reconnects.
              </p>
            )}
          </div>
          <div className="kd-task-buttons">
            <button
              className="kd-button"
              onClick={() => void s.approve(task.pendingApprovalId!, false)}
            >
              Decline
            </button>
            <button
              className="kd-button primary"
              disabled={!approvalReady}
              onClick={() => void s.approve(task.pendingApprovalId!, true)}
            >
              Approve once
            </button>
          </div>
        </div>
      )}
      {task.error && (
        <p className="kd-task-failure" role="alert">
          <AlertCircle size={17} />
          {task.error}
        </p>
      )}
      <div className="kd-task-inspect">
        <section className="kd-task-result" aria-label="Task output">
          <div className="kd-task-section-head">
            <h3>{active(task) ? "Output so far" : "Result"}</h3>
            {task.output && (
              <CopyButton text={task.output} label="Copy task output" />
            )}
          </div>
          {task.output ? (
            <TaskOutput output={deferredOutput} />
          ) : (
            <p className="kd-task-waiting">
              {task.status === "queued"
                ? "Waiting for a bot to start this task."
                : active(task)
                  ? "Output will appear here as the bot works."
                  : "This run produced no output."}
            </p>
          )}
        </section>
        <section className="kd-task-history" aria-label="Tool activity">
          <div className="kd-task-section-head">
            <h3>Tool activity</h3>
            <span>{activities.length}</span>
          </div>
          {activities.length ? (
            <ol>
              {activities.map((activity) => (
                <li key={activity.id} data-status={activity.status}>
                  <span className="kd-task-event-icon" aria-hidden="true">
                    {activity.status === "completed" ? (
                      <Check size={13} />
                    ) : activity.status === "failed" ? (
                      <AlertCircle size={13} />
                    ) : (
                      <Wrench size={13} />
                    )}
                  </span>
                  <div>
                    <strong>{toolName(activity.name)}</strong>
                    <span className="kd-task-event-status">
                      {activity.status === "approval_required"
                        ? "Needs approval"
                        : activity.status === "started"
                          ? "Started"
                          : activity.status.charAt(0).toUpperCase() +
                            activity.status.slice(1)}
                    </span>
                    {activity.description && <p>{activity.description}</p>}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="kd-task-waiting">No tool activity recorded.</p>
          )}
        </section>
      </div>
      <div className="kd-task-footer">
        {active(task) ? (
          <button
            className="kd-button"
            onClick={() => void action(task, false)}
          >
            <Square size={13} />
            Cancel task
          </button>
        ) : task.parentId ? (
          <p className="kd-muted">
            Retry the parent task to keep its delegation permissions.
          </p>
        ) : (
          <button className="kd-button" onClick={() => void action(task, true)}>
            <RotateCcw size={14} />
            Retry task
          </button>
        )}
        {canDelete(task) && (
          <button
            className="kd-button danger"
            onClick={() => setDeleting(task)}
          >
            <Trash2 size={14} />
            Delete task
          </button>
        )}
      </div>
    </section>
  );
  const visibleBranch = (item: TaskRun, ancestors: string[] = []): boolean =>
    !ancestors.includes(item.id) &&
    (matchesFilter(item, filter) ||
      runs.some(
        (child) =>
          child.parentId === item.id &&
          visibleBranch(child, [...ancestors, item.id]),
      ));
  const node = (saved: TaskRun, ancestors: string[] = []): React.ReactNode => {
    if (ancestors.includes(saved.id) || !visibleBranch(saved)) return null;
    const item = task?.id === saved.id ? task : saved;
    const children = runs.filter((t) => t.parentId === item.id);
    const agent = s.data.agents.find((a) => a.id === item.agentId);
    const isSelected = selected === item.id;
    return (
      <li
        className="kd-supervised-task"
        data-status={item.status}
        data-selected={isSelected}
        data-run-id={item.id}
        key={item.id}
      >
        <div className="kd-supervised-row">
          <button
            className="kd-supervised-open"
            aria-expanded={isSelected}
            onClick={() => setSelected(isSelected ? null : item.id)}
          >
            <AgentAvatar kind={agent?.avatar} id={agent?.id} size={34} />
            <span>
              <strong>{item.prompt}</strong>
              <small>
                {agent?.name || "Bot"}
                <span>{formatTime(item.createdAt)}</span>
                {!matchesFilter(saved, filter) && <span>Parent task</span>}
              </small>
            </span>
            <ChevronDown size={16} className="kd-task-expand" />
          </button>
          <span className="kd-run-state" data-status={item.status}>
            <span aria-hidden="true" />
            {statusLabel[item.status]}
          </span>
        </div>
        {isSelected && detail}
        {children.length > 0 && (
          <details className="kd-task-children" open>
            <summary>
              <ChevronDown size={13} />
              {children.length} delegated{" "}
              {children.length === 1 ? "task" : "tasks"}
            </summary>
            <ul>
              {children.map((child) => node(child, [...ancestors, item.id]))}
            </ul>
          </details>
        )}
      </li>
    );
  };
  const roots = runs
    .filter(
      (t) =>
        !t.parentId || !s.data.tasks.some((parent) => parent.id === t.parentId),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="kd-page kd-tasks-page">
      <div className="kd-page-head">
        <div>
          <h1>Tasks</h1>
          <p>Follow your bots and the work they delegate.</p>
        </div>
        {supported && (
          <button
            className="kd-button primary"
            onClick={() => {
              setDialogError("");
              setModel(defaultModel(agentId));
              setCreating(true);
            }}
          >
            <Plus size={15} />
            Delegate a task
          </button>
        )}
      </div>
      {s.adapter?.mode === "demo" && (
        <p className="kd-info-banner">
          Scripted task playback. No models, tools or background jobs run here.
        </p>
      )}
      {!supported ? (
        <Empty
          title="Connect a task-capable Core"
          description="Connect Kozmo Core to run tasks and follow the work your bots delegate."
        >
          <button className="kd-button" onClick={() => s.setView("Settings")}>
            Open Settings
          </button>
        </Empty>
      ) : s.data.tasks.length === 0 ? (
        <Empty
          title="No tasks yet"
          description="Give a bot a task. Its progress, tools, and result will appear here."
        />
      ) : (
        <>
          <div
            className="kd-task-filters"
            role="group"
            aria-label="Filter tasks"
          >
            {(
              [
                { id: "all", label: "All tasks" },
                { id: "active", label: "In progress" },
                { id: "attention", label: "Needs attention" },
                { id: "completed", label: "Completed" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.id === "active" && <Clock size={14} />}
                <span>{item.label}</span>
                <strong>
                  {runs.filter((task) => matchesFilter(task, item.id)).length}
                </strong>
              </button>
            ))}
          </div>
          {roots.some((item) => visibleBranch(item)) ? (
            <ul className="kd-supervision-list">{roots.map((t) => node(t))}</ul>
          ) : (
            <div className="kd-task-filter-empty">
              <Check size={22} />
              <h2>
                {filter === "attention"
                  ? "Nothing needs your attention"
                  : "No matching tasks"}
              </h2>
              <p>
                {filter === "attention"
                  ? "Approvals, failures, and interrupted runs will appear here."
                  : "Choose another filter to see your other runs."}
              </p>
              <button className="kd-button" onClick={() => setFilter("all")}>
                Show all tasks
              </button>
            </div>
          )}
        </>
      )}
      {creating && (
        <Dialog title="Delegate a task" onClose={() => setCreating(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setDialogError("");
              setSaving(true);
              try {
                const result = await s.adapter!.startTask!({
                  agentId,
                  prompt,
                  model,
                });
                await s.refresh();
                setCreating(false);
                setFilter("all");
                setSelected(result.id);
                setPrompt("");
              } catch (error) {
                setDialogError(
                  error instanceof Error
                    ? error.message
                    : "Could not start task.",
                );
              } finally {
                setSaving(false);
              }
            }}
          >
            <label className="kd-field">
              Bot
              <select
                value={agentId}
                onChange={(e) => {
                  setAgentId(e.target.value);
                  setModel(defaultModel(e.target.value));
                }}
                required
              >
                <option value="">Choose a bot</option>
                {s.data.agents
                  .filter((a) => !a.archived)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="kd-field">
              Model
              <select
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                <option value="">Choose a model</option>
                {models.map((id) => (
                  <option key={id} value={id}>
                    {id === "demo" ? "Demo model" : id}
                  </option>
                ))}
              </select>
            </label>
            {!models.length && (
              <p className="kd-muted">
                Connect an account in Settings → Subscriptions or add a provider
                in Settings → AI providers.
              </p>
            )}
            <label className="kd-field">
              Task
              <textarea
                required
                rows={5}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the outcome you need…"
              />
            </label>
            {dialogError && (
              <p className="kd-error-text" role="alert">
                {dialogError}
              </p>
            )}
            <p className="kd-muted">
              {s.adapter?.mode === "demo"
                ? "This plays a scripted example using the bot’s delegation settings. No model or tools are called."
                : "This run uses the selected model and the bot’s saved tool permissions and delegation settings."}
            </p>
            <div className="kd-dialog-actions">
              <button
                className="kd-button primary"
                disabled={saving || !prompt.trim() || !model || !agentId}
              >
                {saving ? "Starting…" : "Start task"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {deleting && (
        <Dialog title="Delete this task?" onClose={() => setDeleting(null)}>
          <p className="kd-muted">
            This removes the saved task and its output. Your conversations and
            bots are kept.
          </p>
          <p className="kd-task-prompt">{deleting.prompt.slice(0, 160)}</p>
          <div className="kd-dialog-actions">
            <button
              className="kd-button"
              disabled={saving}
              onClick={() => setDeleting(null)}
            >
              Keep task
            </button>
            <button
              className="kd-button danger"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                await s.remove("tasks", deleting.id);
                if (selected === deleting.id) setSelected(null);
                setDeleting(null);
                setSaving(false);
              }}
            >
              Delete task
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
