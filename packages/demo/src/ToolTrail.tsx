import { useEffect, useId, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import type { Message, TaskRun, ToolActivity } from "@kozmo/types";
import type { WorkspaceState } from "./useWorkspace";
import { AgentAvatar, formatApprovalPayload, toolName } from "./components";
import {
  approvalAction,
  isPendingApproval,
  targetLabel,
  useApprovals,
} from "./Approvals";

export const activeTask = (t: TaskRun) =>
  ["queued", "running", "awaiting_approval"].includes(t.status);
export const taskLabel: Record<TaskRun["status"], string> = {
  queued: "Queued",
  running: "Working",
  awaiting_approval: "Needs approval",
  completed: "Finished",
  failed: "Couldn’t finish",
  cancelled: "Stopped",
  interrupted: "Interrupted",
};
export function turnTasks(message: Message, tasks: TaskRun[]) {
  const ids = new Set(
    tasks
      .filter(
        (t) => t.id === message.taskId || t.assistantMessageId === message.id,
      )
      .map((t) => t.id),
  );
  for (let n = 0; n < 4; n++)
    for (const t of tasks) if (t.parentId && ids.has(t.parentId)) ids.add(t.id);
  return tasks.filter((t) => ids.has(t.id));
}
export function inspect(detail: {
  taskId?: string;
  activity?: ToolActivity;
  messageId?: string;
}) {
  window.dispatchEvent(new CustomEvent("kozmo:inspect", { detail }));
}
export function activityLabel(t: ToolActivity) {
  return t.status === "completed"
    ? "Finished"
    : t.status === "failed"
      ? "Couldn’t finish"
      : t.status === "approval_required"
        ? "Needs approval"
        : "Working";
}
export function ActivityList({
  items,
  messageId,
  taskId,
}: {
  items: ToolActivity[];
  messageId?: string;
  taskId?: string;
}) {
  const [all, setAll] = useState(false);
  const visible = all ? items : items.slice(-3);
  return (
    <>
      <ol className="kd-work-list">
        {visible.map((t) => (
          <li key={t.id} data-status={t.status}>
            <button onClick={() => inspect({ activity: t, messageId, taskId })}>
              {t.status === "completed" ? (
                <Check size={15} />
              ) : t.status === "failed" ? (
                <AlertCircle size={15} />
              ) : (
                <Clock size={15} />
              )}
              <span>
                <strong>{toolName(t.name)}</strong>
                <code>{t.description}</code>
              </span>
              <small>{activityLabel(t)}</small>
            </button>
          </li>
        ))}
      </ol>
      {items.length > 3 && (
        <button className="kd-text-btn" onClick={() => setAll((x) => !x)}>
          {all ? "Show recent actions" : `Show all ${items.length} actions`}
        </button>
      )}
    </>
  );
}
export function TurnWork({
  s,
  message,
  tasks,
}: {
  s: WorkspaceState;
  message: Message;
  tasks: TaskRun[];
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const store = useApprovals();
  const taskIds = new Set(tasks.map((t) => t.id));
  const resolved = store.items.filter(
    (request) =>
      !isPendingApproval(request) &&
      (request.assistantMessageId === message.id ||
        taskIds.has(request.taskId) ||
        message.activities?.some(
          (activity) => activity.approvalId === request.id,
        )),
  );
  const items =
    message.activities ||
    tasks.find((t) => t.id === message.taskId)?.activities ||
    [];
  const children = tasks.filter(
    (t) => t.parentId && tasks.some((p) => p.id === t.parentId),
  );
  const live = message.status === "streaming";
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [live]);
  if (!items.length && !children.length && !resolved.length) return null;
  const current = [...items]
    .reverse()
    .find((t) =>
      ["started", "running", "approval_required"].includes(t.status),
    );
  const completed = items.filter((t) => t.status === "completed").length;
  const names = [
    ...new Set(
      children.map(
        (t) => s.data.agents.find((a) => a.id === t.agentId)?.name || t.agentId,
      ),
    ),
  ];
  const outcome =
    tasks.find((t) => t.id === message.taskId)?.outcomeReason ||
    (message.error?.code === "APPROVAL_DENIED"
      ? "declined"
      : message.error?.code === "APPROVAL_EXPIRED"
        ? "expired"
        : undefined);
  const summary = children.length
    ? `${live ? "Working" : "Worked"} with ${names.join(" and ")}`
    : live && current
      ? toolName(current.name)
      : items.length
        ? `${completed} ${completed === 1 ? "action" : "actions"} completed`
        : "Request reviewed";
  const urls = [
    ...new Set(
      items
        .filter(
          (t) =>
            t.status === "completed" &&
            ["web_fetch", "browser_navigate", "browser_read"].includes(t.name),
        )
        .flatMap((t) => t.description.match(/https?:\/\/[^\s<>"']+/g) ?? []),
    ),
  ];
  return (
    <div className="kd-turn-work">
      <button
        className="kd-work-summary"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((x) => !x)}
      >
        <ChevronDown size={15} className={open ? "is-open" : ""} />
        <span>
          {s.adapter?.mode === "demo" ? `Scripted: ${summary}` : summary}
        </span>
        <small>
          {outcome === "declined"
            ? "Declined"
            : outcome === "expired"
              ? "Expired"
              : message.status === "cancelled"
                ? "Stopped"
                : live
                  ? "In progress"
                  : items.some((t) => t.status === "failed")
                    ? "See details"
                    : "Finished"}
          {live &&
            ` · ${Math.max(0, Math.floor((now - Date.parse(message.createdAt)) / 1000))}s`}
        </small>
      </button>
      {resolved.map((request) => (
        <details
          className="kd-resolved-approval"
          key={request.id}
          data-approval-id={request.id}
        >
          <summary>
            <ShieldCheck size={13} aria-hidden="true" />
            <span>
              {request.status === "approved"
                ? "Approved once"
                : request.status === "denied"
                  ? "Declined · Nothing ran"
                  : "Expired · Nothing ran"}
            </span>
            <span className="kd-resolved-action">
              {approvalAction(request.tool)}
            </span>
          </summary>
          <div>
            <p>
              {request.agentName} · {targetLabel(request.target)}
            </p>
            <pre tabIndex={0}>{formatApprovalPayload(request.payload)}</pre>
            {request.status === "approved" && (
              <p>
                {s.adapter?.mode === "demo"
                  ? "Approved once. Nothing ran in this scripted demo."
                  : "Allowed once. Open work details for the execution outcome."}
              </p>
            )}
          </div>
        </details>
      ))}
      {open && (
        <div id={id} className="kd-work-details">
          <ActivityList items={items} messageId={message.id} />
          {children.length > 0 && (
            <section className="kd-team-work">
              <h3>
                Team work · Scripted{" "}
                <small>
                  {children.filter((t) => t.status === "completed").length} of{" "}
                  {children.length} finished
                </small>
              </h3>
              {children.map((t) => {
                const a = s.data.agents.find((a) => a.id === t.agentId);
                const approval = store.items.find(
                  (r) => r.taskId === t.id && r.status === "pending",
                );
                return (
                  <div key={t.id} className="kd-team-row">
                    <AgentAvatar id={a?.id} kind={a?.avatar} size={26} />
                    <button
                      onClick={() =>
                        inspect({ taskId: t.id, messageId: message.id })
                      }
                    >
                      <strong>{a?.name || t.agentId}</strong>
                      <span>{t.prompt}</span>
                      <small>
                        {taskLabel[t.status]}
                        {t.activities?.at(-1)?.description
                          ? ` · ${t.activities.at(-1)!.description}`
                          : ""}
                      </small>
                    </button>
                    {approval ? (
                      <button
                        className="kd-text-btn"
                        onClick={() => {
                          const card = document.querySelector<HTMLElement>(
                            `[data-approval-id="${approval.id}"]`,
                          );
                          card?.scrollIntoView({ block: "center" });
                          card
                            ?.querySelector<HTMLElement>("h3")
                            ?.focus({ preventScroll: true });
                        }}
                      >
                        Review request
                      </button>
                    ) : (
                      <button
                        className="kd-text-btn"
                        onClick={() =>
                          inspect({ taskId: t.id, messageId: message.id })
                        }
                      >
                        {activeTask(t) ? "View work" : "View result"}
                      </button>
                    )}
                  </div>
                );
              })}
            </section>
          )}
        </div>
      )}
      {urls.length > 0 && (
        <div className="kd-source-links">
          <span>Links used</span>
          {urls.map((url) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              {new URL(url).hostname}
              <ExternalLink size={12} />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
