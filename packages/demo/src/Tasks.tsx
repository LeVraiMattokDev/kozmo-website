"use client";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
} from "lucide-react";
import type { TaskRun } from "@kozmo/types";
import type { WorkspaceState } from "./useWorkspace";
import { AgentAvatar, CopyButton, Dialog, Empty } from "./components";
import { ApprovalCard, targetLabel, useApprovals } from "./Approvals";
import { ActivityList, activeTask, taskLabel } from "./ToolTrail";
import { MarkdownBody } from "./MessageList";
import { useTaskWatch } from "./RunInspector";
import { ModelPicker } from "./ModelPicker";
import { modelForSelection, modelSelectable } from "./useModels";
type Filter = "all" | "running" | "attention" | "completed";
const matches = (t: TaskRun, f: Filter) =>
  f === "all" ||
  (f === "running"
    ? activeTask(t)
    : f === "attention"
      ? ["awaiting_approval", "failed", "interrupted"].includes(t.status)
      : t.status === "completed");
const routeTask = () =>
  decodeURIComponent(location.hash.match(/^#\/tasks\/([^?]+)/)?.[1] || "");
export function Tasks({ s }: { s: WorkspaceState }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [bot, setBot] = useState("");
  const [delegated, setDelegated] = useState(true);
  const [selected, setSelected] = useState(() =>
    routeTask() === "new" ? "" : routeTask(),
  );
  const resumeCreate = useRef(false);
  useEffect(() => {
    if (s.view === "Tasks" && resumeCreate.current) {
      resumeCreate.current = false;
      setCreating(true);
    }
  }, [s.view]);
  const [creating, setCreating] = useState(() => routeTask() === "new");
  const [prompt, setPrompt] = useState("");
  const [agentId, setAgentId] = useState(s.agentId);
  const [model, setModel] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<TaskRun | null>(null);
  const [tab, setTab] = useState("Result");
  const output = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const [unread, setUnread] = useState(false);
  const watched = useTaskWatch(s, selected);
  const task = watched.task;
  const approvals = useApprovals();
  const supported =
    !!s.adapter?.startTask &&
    (s.adapter.mode === "demo" || s.capabilities.includes("tasks"));
  const inherited =
    s.data.agents.find((a) => a.id === agentId)?.model || s.workspaceDefault;
  const effective = model || inherited;
  const eligible = modelSelectable(modelForSelection(effective, s.models));
  useEffect(() => {
    const route = () => {
      const id = routeTask();
      if (id === "new") setCreating(true);
      else setSelected(id);
    };
    const open = (e: Event) => {
      const id = (e as CustomEvent<{ id: string }>).detail.id;
      setSelected(id);
      location.hash = `/tasks/${id}`;
    };
    window.addEventListener("hashchange", route);
    window.addEventListener("kozmo:task", open);
    return () => {
      window.removeEventListener("hashchange", route);
      window.removeEventListener("kozmo:task", open);
    };
  }, []);
  useEffect(() => {
    follow.current = true;
    setUnread(false);
    setTab("Result");
  }, [selected]);
  useEffect(() => {
    if (!body.current || !output.current) return;
    const el = output.current;
    const resize = new ResizeObserver(() => {
      if (follow.current) el.scrollTop = el.scrollHeight;
      else setUnread(true);
    });
    resize.observe(body.current);
    return () => resize.disconnect();
  }, [selected, tab, task?.id]);
  const open = (id: string) => {
    setSelected(id);
    location.hash = id ? `/tasks/${id}` : "/tasks";
  };
  const runs = s.data.tasks.map((t) => (task?.id === t.id ? task : t));
  const visible = runs
    .filter(
      (t) =>
        matches(t, filter) &&
        (!bot || t.agentId === bot) &&
        (delegated || !t.parentId) &&
        `${t.prompt} ${s.data.agents.find((a) => a.id === t.agentId)?.name || ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.status === "awaiting_approval") -
          Number(a.status === "awaiting_approval") ||
        Number(activeTask(b)) - Number(activeTask(a)) ||
        b.updatedAt.localeCompare(a.updatedAt),
    );
  const act = async (retry: boolean) => {
    if (!task || saving) return;
    setSaving(true);
    setError("");
    try {
      if (retry) {
        const next = await s.adapter!.retryTask!(task.id);
        open(next.id);
      } else await s.adapter!.cancelTask!(task.id);
      await s.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t update task.");
    } finally {
      setSaving(false);
    }
  };
  const detail = task && (
    <section className="kd-task-detail" aria-label="Selected task">
      <div className="kd-task-detail-head">
        <button className="kd-text-btn kd-back-tasks" onClick={() => open("")}>
          <ArrowLeft size={15} />
          Back to tasks
        </button>
        <span className="kd-run-state" data-status={task.status}>
          {taskLabel[task.status]}
        </span>
      </div>
      <h2>{task.prompt}</h2>
      <p className="kd-task-identity">
        <AgentAvatar id={task.agentId} size={26} />
        {s.data.agents.find((a) => a.id === task.agentId)?.name || task.agentId}
      </p>
      <dl className="kd-task-facts">
        <div>
          <dt>Model</dt>
          <dd>{task.modelProvenance?.effectiveId || task.model}</dd>
        </div>
        <div>
          <dt>Runs on</dt>
          <dd>{targetLabel(task.target)}</dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>
            <time dateTime={task.updatedAt}>
              {new Date(task.updatedAt).toLocaleString()}
            </time>
          </dd>
        </div>
      </dl>
      {task.parentId && (
        <button className="kd-text-btn" onClick={() => open(task.parentId!)}>
          View parent task
        </button>
      )}
      {approvals.items
        .filter((a) => a.taskId === task.id && a.status === "pending")
        .map((a) => (
          <ApprovalCard key={a.id} id={a.id} s={s} />
        ))}
      {(error || watched.error) && (
        <p className="kd-error-text">
          {error || "Live updates paused. Showing the last received state."}{" "}
          {watched.error && (
            <button className="kd-text-btn" onClick={watched.reconnect}>
              Reconnect updates
            </button>
          )}
        </p>
      )}
      {task.outcomeReason ? (
        <p className="kd-turn-outcome">
          {task.outcomeReason === "declined"
            ? "Action declined. Nothing ran."
            : task.outcomeReason === "expired"
              ? "Request expired. Nothing ran."
              : task.outcomeReason === "interrupted"
                ? "Stopped when Core restarted. Completed actions are kept."
                : "Stopped. The partial result is kept."}
        </p>
      ) : (
        task.error && (
          <p className="kd-task-failure">
            <AlertCircle size={16} />
            {task.error}
            {task.errorCode && <code>{task.errorCode}</code>}
          </p>
        )
      )}
      <div className="kd-task-tabs" role="group" aria-label="Task detail view">
        {["Result", "Activity", "Details"].map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        ref={output}
        className="kd-task-output"
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 60;
          if (follow.current) setUnread(false);
        }}
      >
        <div ref={body}>
          {tab === "Result" ? (
            <>
              {task.output ? (
                <>
                  <div className="kd-task-section-head">
                    <h3>{activeTask(task) ? "Output so far" : "Result"}</h3>
                    <CopyButton text={task.output} label="Copy result" />
                  </div>
                  <MarkdownBody content={task.output} />
                </>
              ) : (
                <p className="kd-muted">
                  {activeTask(task)
                    ? "The result will appear here as the bot works."
                    : "No reply text was produced. Recorded actions are kept in Activity."}
                </p>
              )}
            </>
          ) : tab === "Activity" ? (
            <>
              <ActivityList items={task.activities || []} taskId={task.id} />
              {approvals.items
                .filter((a) => a.taskId === task.id && a.status !== "pending")
                .map((a) => (
                  <ApprovalCard key={a.id} id={a.id} s={s} />
                ))}
            </>
          ) : (
            <dl className="kd-task-facts">
              <div>
                <dt>Created</dt>
                <dd>{new Date(task.createdAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt>Run ID</dt>
                <dd>
                  <code>{task.id}</code>
                </dd>
              </div>
              <div>
                <dt>Delegated runs</dt>
                <dd>{task.children.length}</dd>
              </div>
              {task.modelProvenance && (
                <div>
                  <dt>Model selection</dt>
                  <dd>From {task.modelProvenance.inheritedFrom}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>
      {unread && (
        <button
          className="kd-button kd-task-jump"
          onClick={() => {
            follow.current = true;
            if (output.current)
              output.current.scrollTop = output.current.scrollHeight;
            setUnread(false);
          }}
        >
          Jump to latest ↓
        </button>
      )}
      <div className="kd-task-footer">
        {activeTask(task) ? (
          <button
            className="kd-button"
            disabled={saving}
            onClick={() => void act(false)}
          >
            <Square size={14} />
            {saving ? "Stopping…" : "Stop task"}
          </button>
        ) : (
          !task.parentId &&
          ["failed", "cancelled", "interrupted"].includes(task.status) && (
            <button
              className="kd-button"
              disabled={saving || task.retryable === false}
              onClick={() => setRetrying(true)}
            >
              <RotateCcw size={14} />
              Retry task
            </button>
          )
        )}
        {task.errorCode?.startsWith("MODEL_") ||
        (task.providerId && task.status === "failed") ? (
          <button
            className="kd-text-btn"
            onClick={() => s.openSettings("Models & providers")}
          >
            Open provider
          </button>
        ) : null}
        {task.conversationId && (
          <button
            className="kd-text-btn"
            onClick={() => {
              const c = s.data.conversations.find(
                (c) => c.id === task.conversationId,
              );
              if (c) s.openChat(c);
            }}
          >
            Open conversation
          </button>
        )}
        {!activeTask(task) && !runs.some((t) => t.parentId === task.id) && (
          <button
            className="kd-icon-btn"
            aria-label="Delete task"
            onClick={() => setDeleting(task)}
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </section>
  );
  const [retrying, setRetrying] = useState(false);
  return (
    <div className="kd-page kd-tasks-page">
      <div className="kd-page-head">
        <div>
          <h1>Tasks</h1>
          <p>Supervise every run, including delegated work.</p>
        </div>
        {supported && (
          <button
            className="kd-button primary"
            onClick={() => setCreating(true)}
          >
            <Plus size={15} />
            New task
          </button>
        )}
      </div>
      <p className="kd-info-banner">
        Scripted task playback. No models, tools or background jobs run here.
      </p>
      {!supported ? (
        <Empty
          title="This Core doesn’t support tasks"
          description="Connect a task-capable Core to start work and follow its progress."
        >
          <button
            className="kd-button"
            onClick={() => s.openSettings("Connection")}
          >
            Connection details
          </button>
        </Empty>
      ) : (
        <>
          <div
            className="kd-task-filters"
            role="group"
            aria-label="Filter tasks"
          >
            {(
              [
                { id: "all", label: "All" },
                { id: "running", label: "Running" },
                { id: "attention", label: "Needs attention" },
                { id: "completed", label: "Completed" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
                <strong>{runs.filter((t) => matches(t, f.id)).length}</strong>
              </button>
            ))}
          </div>
          <div className="kd-task-search">
            <div className="kd-search-input">
              <Search size={16} />
              <input
                type="search"
                aria-label="Search tasks"
                placeholder="Search tasks…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter tasks by bot"
              value={bot}
              onChange={(e) => setBot(e.target.value)}
            >
              <option value="">All bots</option>
              {s.data.agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                checked={delegated}
                onChange={(e) => setDelegated(e.target.checked)}
              />
              Delegated runs
            </label>
          </div>
          {filter === "running" && (
            <p className="kd-muted">
              Running includes queued work and runs waiting for approval.
            </p>
          )}
          {s.taskError && (
            <p className="kd-error-text">
              Couldn’t refresh tasks. Showing the last received state.{" "}
              <button className="kd-text-btn" onClick={() => void s.refresh()}>
                Retry
              </button>
            </p>
          )}
          <div className="kd-supervision" data-selected={!!selected}>
            <div className="kd-supervision-list">
              {visible.length ? (
                visible.map((t) => (
                  <button
                    key={t.id}
                    className="kd-task-row"
                    aria-current={selected === t.id ? "true" : undefined}
                    data-status={t.status}
                    onClick={() => open(t.id)}
                  >
                    <AgentAvatar id={t.agentId} size={30} />
                    <span>
                      <strong>
                        {t.parentId && "↳ "}
                        {t.prompt}
                      </strong>
                      <small>
                        {s.data.agents.find((a) => a.id === t.agentId)?.name ||
                          t.agentId}{" "}
                        · {taskLabel[t.status]}
                      </small>
                    </span>
                    {t.status === "awaiting_approval" ? (
                      <AlertCircle size={16} />
                    ) : t.status === "completed" ? (
                      <Check size={16} />
                    ) : activeTask(t) ? (
                      <Clock size={16} />
                    ) : null}
                  </button>
                ))
              ) : (
                <Empty
                  title={runs.length ? "No matching tasks" : "No tasks yet"}
                  description={
                    runs.length
                      ? "Choose another filter or search term."
                      : "Give a bot an outcome and follow its progress here."
                  }
                />
              )}
            </div>
            {detail || (
              <div className="kd-task-selection-empty">
                <Empty
                  title="Select a task"
                  description="Review its result, actions, and approvals alongside your run list."
                />
              </div>
            )}
          </div>
        </>
      )}
      {creating && (
        <Dialog
          title="Give a bot a task"
          onClose={() => {
            if (!saving) setCreating(false);
          }}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              setError("");
              try {
                const run = await s.adapter!.startTask!({
                  agentId,
                  prompt,
                  ...(model ? { model } : {}),
                });
                await s.refresh();
                setCreating(false);
                setPrompt("");
                setFilter("all");
                open(run.id);
              } catch (e) {
                setError(
                  e instanceof Error
                    ? e.message
                    : "Couldn’t start task. Your draft is kept.",
                );
              } finally {
                setSaving(false);
              }
            }}
          >
            <label className="kd-field">
              Outcome
              <textarea
                autoFocus
                required
                rows={5}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Compare these options and recommend one with sources…"
              />
            </label>
            <label className="kd-field">
              Bot
              <select
                value={agentId}
                required
                onChange={(e) => setAgentId(e.target.value)}
              >
                {s.data.agents
                  .filter((a) => !a.archived)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </select>
            </label>
            <div className="kd-field">
              <span>Model</span>
              <ModelPicker
                models={s.models}
                providers={s.data.providers}
                value={model}
                onChange={setModel}
                inherited={{ label: "Use bot default", model: inherited }}
                onManage={() => {
                  resumeCreate.current = true;
                  setCreating(false);
                  s.openSettings("Models & providers");
                }}
                onRefresh={s.modelCatalog.refresh}
              />
            </div>
            <p className="kd-muted">
              {targetLabel(
                s.data.agents.find((a) => a.id === agentId)?.target || {
                  kind: "local",
                },
              )}
              <br />
              Kozmo will use this bot’s saved tools and approval rules.
            </p>
            {!eligible && (
              <div className="kd-task-setup">
                <p className="kd-error-text">
                  Connect AI or choose an available model before starting. Your
                  task draft is kept.
                </p>
                <button
                  type="button"
                  className="kd-button"
                  onClick={() => {
                    resumeCreate.current = true;
                    setCreating(false);
                    s.openSettings("Models & providers");
                  }}
                >
                  Connect AI
                </button>
              </div>
            )}
            {error && (
              <p className="kd-error-text" role="alert">
                {error}
              </p>
            )}
            <div className="kd-dialog-actions">
              <button
                type="button"
                className="kd-button"
                onClick={() => setCreating(false)}
              >
                Cancel
              </button>
              <button
                className="kd-button primary"
                disabled={saving || !prompt.trim() || !agentId || !eligible}
              >
                {saving ? "Starting…" : "Start task"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {retrying && (
        <Dialog title="Retry this task?" onClose={() => setRetrying(false)}>
          <p>
            A new run may repeat actions. Changes already made stay in place.
            The original run is kept.
          </p>
          <div className="kd-dialog-actions">
            <button
              className="kd-button"
              autoFocus
              onClick={() => setRetrying(false)}
            >
              Cancel
            </button>
            <button
              className="kd-button primary"
              onClick={() => {
                setRetrying(false);
                void act(true);
              }}
            >
              Start a new attempt
            </button>
          </div>
        </Dialog>
      )}
      {deleting && (
        <Dialog title="Delete task?" onClose={() => setDeleting(null)}>
          <p>
            This removes the saved task and output. Completed actions and files
            stay in place.
          </p>
          <div className="kd-dialog-actions">
            <button
              className="kd-button"
              autoFocus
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
                if (await s.remove("tasks", deleting.id)) {
                  if (selected === deleting.id) open("");
                  setDeleting(null);
                }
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
