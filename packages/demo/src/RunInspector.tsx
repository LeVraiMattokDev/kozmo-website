import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, X } from "lucide-react";
import type { TaskRun, ToolActivity } from "@kozmo/types";
import { ApprovalCard, targetLabel, useApprovals } from "./Approvals";
import { ActivityList, activeTask, taskLabel } from "./ToolTrail";
import { MarkdownBody } from "./MessageList";
import { CopyButton, Empty, toolName } from "./components";
import type { WorkspaceState } from "./useWorkspace";
export type InspectorSelection = {
  taskId?: string;
  activity?: ToolActivity;
  messageId?: string;
};
export function useTaskWatch(s: WorkspaceState, id?: string) {
  const [live, setLive] = useState<TaskRun>();
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    setLive(undefined);
    setError("");
    if (!id || !s.adapter?.watchTask) return;
    const abort = new AbortController();
    void (async () => {
      try {
        for await (const event of s.adapter!.watchTask!(id, abort.signal)) {
          if (abort.signal.aborted) return;
          if (event.type === "task") setLive(event.task);
          if (event.type === "delta")
            setLive((t) => (t ? { ...t, output: t.output + event.text } : t));
          if (event.type === "tool")
            setLive((t) =>
              t
                ? {
                    ...t,
                    activities: t.activities?.some(
                      (a) => a.id === event.activity.id,
                    )
                      ? t.activities.map((a) =>
                          a.id === event.activity.id ? event.activity : a,
                        )
                      : [...(t.activities ?? []), event.activity],
                  }
                : t,
            );
        }
      } catch (e) {
        if (!abort.signal.aborted)
          setError(
            e instanceof Error
              ? e.message
              : "Live updates paused. Showing the last received state.",
          );
      }
    })();
    return () => abort.abort();
  }, [id, s.adapter, revision]);
  const saved = s.data.tasks.find((t) => t.id === id);
  const task =
    live && (!saved || live.updatedAt >= saved.updatedAt) ? live : saved;
  return { task, error, reconnect: () => setRevision((n) => n + 1) };
}
export function RunInspector({
  s,
  selection,
  onClose,
}: {
  s: WorkspaceState;
  selection: InspectorSelection;
  onClose: () => void;
}) {
  const [narrow, setNarrow] = useState(
    () => window.matchMedia("(max-width: 1279px)").matches,
  );
  const [wide, setWide] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const opener = useRef(document.activeElement);
  useEffect(
    () => () => {
      if (
        !narrow &&
        opener.current instanceof HTMLElement &&
        opener.current.isConnected
      )
        opener.current.focus({ preventScroll: true });
    },
    [],
  );
  const [tab, setTab] = useState(
    selection.activity?.name.startsWith("web_")
      ? "Sources"
      : selection.activity?.name.startsWith("file_") ||
          selection.activity?.name === "text_search"
        ? "Files"
        : selection.activity
          ? "Commands"
          : "Result",
  );
  const watched = useTaskWatch(s, selection.taskId);
  const store = useApprovals();
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1279px)");
    const change = () => setNarrow(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useLayoutEffect(() => {
    if (narrow) modal.current?.showModal();
    return () => modal.current?.close();
  }, [narrow]);
  useEffect(() => {
    setTab(
      selection.activity?.name.startsWith("web_")
        ? "Sources"
        : selection.activity?.name.startsWith("file_") ||
            selection.activity?.name === "text_search"
          ? "Files"
          : selection.activity
            ? "Commands"
            : "Result",
    );
  }, [selection]);
  const message =
    s.data.conversations
      .find((c) => c.id === s.conversationId)
      ?.messages.find((m) => m.id === selection.messageId) ??
    s.data.conversations
      .find((c) => c.id === s.conversationId)
      ?.messages.filter((m) => m.role === "assistant")
      .at(-1);
  const task =
    watched.task || s.data.tasks.find((t) => t.id === message?.taskId);
  const items = task?.activities || message?.activities || [];
  const activity =
    items.find((a) => a.id === selection.activity?.id) || selection.activity;
  const requests = store.items.filter(
    (a) => a.taskId === task?.id || a.id === activity?.approvalId,
  );
  const tabs = ["Result", "Commands", "Sources", "Files"];
  const panel = (
    <aside
      className={`kd-run-inspector ${wide ? "is-wide" : ""}`}
      aria-label="Work inspector"
    >
      <header>
        <div>
          <h2>
            {task
              ? s.data.agents.find((a) => a.id === task.agentId)?.name || "Task"
              : "Work inspector"}
          </h2>
          <small>{task ? taskLabel[task.status] : "Recorded activity"}</small>
        </div>
        {!narrow && (
          <button
            className="kd-icon-btn"
            aria-label={
              wide ? "Narrow work inspector" : "Expand work inspector"
            }
            title={wide ? "Narrow work inspector" : "Expand work inspector"}
            onClick={() => setWide((value) => !value)}
          >
            {wide ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        )}
        <button
          className="kd-icon-btn"
          aria-label="Close work inspector"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </header>
      <div
        role="tablist"
        aria-label="Inspect work"
        className="kd-inspector-tabs"
      >
        {tabs.map((name, i) => (
          <button
            role="tab"
            key={name}
            id={`inspect-tab-${name}`}
            aria-controls="inspect-content"
            aria-selected={tab === name}
            tabIndex={tab === name ? 0 : -1}
            onClick={() => setTab(name)}
            onKeyDown={(e) => {
              if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
                e.preventDefault();
                const next =
                  e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? tabs.length - 1
                      : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) %
                        tabs.length;
                setTab(tabs[next]);
                document.getElementById(`inspect-tab-${tabs[next]}`)?.focus();
              }
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        id="inspect-content"
        className="kd-inspector-body"
        role="tabpanel"
        aria-labelledby={`inspect-tab-${tab}`}
        tabIndex={0}
      >
        {watched.error && (
          <p className="kd-error-text">
            Live updates paused. Showing the last received state.{" "}
            <button className="kd-text-btn" onClick={watched.reconnect}>
              Reconnect updates
            </button>
          </p>
        )}
        {task && (
          <>
            <p className="kd-task-full-prompt">{task.prompt}</p>
            <p className="kd-inspector-meta">
              {task.model}
              <br />
              {targetLabel(task.target)}
            </p>
          </>
        )}
        {tab === "Result" && (
          <>
            {task?.output || message?.content ? (
              <MarkdownBody content={task?.output || message?.content || ""} />
            ) : (
              <Empty
                title={
                  task && activeTask(task)
                    ? "Waiting for a result"
                    : "No reply text recorded"
                }
                description="Recorded actions remain available in the work tabs."
              />
            )}
            {requests.map((r) => (
              <ApprovalCard key={r.id} id={r.id} s={s} />
            ))}
          </>
        )}
        {tab !== "Result" && (
          <>
            {activity && (
              <section className="kd-action-detail">
                <h3>{toolName(activity.name)}</h3>
                <pre tabIndex={0}>{activity.description}</pre>
                <CopyButton text={activity.description} label="Copy action" />
                {activity.approvalId && (
                  <ApprovalCard id={activity.approvalId} s={s} />
                )}
              </section>
            )}
            <ActivityList
              items={items.filter((a) =>
                tab === "Commands"
                  ? a.name === "shell_run"
                  : tab === "Files"
                    ? a.name.startsWith("file_") || a.name === "text_search"
                    : a.name.startsWith("web_") || a.name.startsWith("browser"),
              )}
              messageId={message?.id}
            />
            <p className="kd-inspector-meta">
              {tab === "Commands"
                ? "Core records action summaries and approval payloads. Raw command output and exit codes are not available in this contract."
                : tab === "Files"
                  ? "File paths are recorded summaries. File previews are unavailable."
                  : "Links recorded in web activity; supporting excerpts are unavailable."}
            </p>
            {tab === "Sources" &&
              items
                .filter((a) => a.name.startsWith("web_"))
                .flatMap(
                  (a) => a.description.match(/https?:\/\/[^\s<>"']+/g) ?? [],
                )
                .map((url, i) => (
                  <p key={`${url}-${i}`}>
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {url}
                    </a>
                  </p>
                ))}
          </>
        )}
        {task && (
          <button
            className="kd-button"
            onClick={() => {
              window.location.hash = `/tasks/${task.id}`;
              s.setView("Tasks");
              onClose();
            }}
          >
            Open full task
          </button>
        )}
      </div>
    </aside>
  );
  return narrow ? (
    <dialog
      ref={modal}
      className="kd-inspector-dialog"
      aria-label="Work inspector"
      onCancel={onClose}
    >
      {panel}
    </dialog>
  ) : (
    panel
  );
}
