import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import type { WorkspaceState } from "./useWorkspace";
import { approvalAction, isPendingApproval, useApprovals } from "./Approvals";
type Toast = { id: string; text: string; action?: () => void; label?: string };
function ToastItem({ item, onClose }: { item: Toast; onClose: () => void }) {
  const [paused, setPaused] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => close.current(), 5000);
    return () => clearTimeout(timer);
  }, [paused]);
  return (
    <div
      className="kd-toast-item"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <Check size={16} aria-hidden="true" />
      <span>{item.text}</span>
      {item.action && (
        <button
          className="kd-text-btn"
          onClick={() => {
            item.action?.();
            onClose();
          }}
        >
          {item.label || "Review"}
        </button>
      )}
      <button
        className="kd-icon-btn"
        aria-label="Dismiss notification"
        onClick={onClose}
      >
        <X size={14} />
      </button>
    </div>
  );
}
export function Toasts({ s }: { s: WorkspaceState }) {
  const [items, setItems] = useState<Toast[]>([]);
  const approvals = useApprovals();
  const seen = useRef(new Set<string>());
  const previous = useRef(new Map<string, string>());
  const initialized = useRef(false);
  const add = (item: Toast) =>
    setItems((list) =>
      [...list.filter((t) => t.id !== item.id), item].slice(-3),
    );
  useEffect(() => {
    if (s.notice) add({ id: crypto.randomUUID(), text: s.notice });
  }, [s.notice]);
  useEffect(() => {
    for (const a of approvals.items.filter(isPendingApproval)) {
      if (seen.current.has(a.id)) continue;
      seen.current.add(a.id);
      if (a.conversationId === s.conversationId && s.view === "Chats") continue;
      add({
        id: a.id,
        text: `${a.agentName || "A bot"} needs approval to ${approvalAction(a.tool)}`,
        action: () => s.setView("Approvals"),
      });
    }
  }, [approvals.items, s.conversationId, s.view]);
  useEffect(() => {
    for (const task of s.data.tasks) {
      const old = previous.current.get(task.id);
      previous.current.set(task.id, task.status);
      if (
        !initialized.current ||
        !old ||
        old === task.status ||
        task.status !== "completed" ||
        s.view === "Tasks" ||
        (s.adapter?.mode === "demo" &&
          (!!task.conversationId || !!task.parentId))
      )
        continue;
      add({
        id: task.id,
        text: `${s.data.agents.find((a) => a.id === task.agentId)?.name || "A bot"} finished a task`,
        label: "View result",
        action: () => {
          location.hash = `/tasks/${task.id}`;
          s.setView("Tasks");
        },
      });
    }
    if (s.loaded) initialized.current = true;
  }, [s.data.tasks, s.loaded, s.view]);
  return (
    <div
      className="kd-toast-queue"
      aria-live="polite"
      aria-relevant="additions"
    >
      {items.map((item) => (
        <ToastItem
          key={item.id}
          item={item}
          onClose={() =>
            setItems((list) => list.filter((t) => t.id !== item.id))
          }
        />
      ))}
    </div>
  );
}
