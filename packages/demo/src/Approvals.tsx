import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { Approval, AgentTarget, KozmoAdapter } from "@kozmo/types";
import { AlertCircle, Clock, ShieldCheck } from "lucide-react";
import { Empty, formatApprovalPayload, toolName } from "./components";
import type { WorkspaceState } from "./useWorkspace";

export function targetLabel(target?: AgentTarget) {
  if (!target) return "Execution target not recorded";
  if (target.kind === "local") return "This computer · Core workspace";
  return `${target.label ? `${target.label} · ` : ""}${target.user ? `${target.user}@` : ""}${target.host}${target.port ? `:${target.port}` : ""}${target.directory ? ` · ${target.directory}` : ""}`;
}
export function approvalAction(tool: string) {
  return tool === "shell_run"
    ? "run a command"
    : tool === "file_write"
      ? "write a file"
      : tool === "memory_save"
        ? "save a memory"
        : tool === "web_fetch"
          ? "open a private address"
          : tool.startsWith("browser")
            ? "use the browser"
            : toolName(tool).toLowerCase();
}
type DecisionState = {
  submitting?: boolean;
  checking?: boolean;
  error?: string;
};
function useApprovalStore(adapter: KozmoAdapter | null) {
  const [items, setItems] = useState<Approval[]>([]);
  const [decisions, setDecisions] = useState<Record<string, DecisionState>>({});
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const locks = useRef(new Set<string>());
  const merge = useCallback(
    (request: Approval) =>
      setItems((list) =>
        list.some((a) => a.id === request.id)
          ? list.map((a) => (a.id === request.id ? request : a))
          : [...list, request],
      ),
    [],
  );
  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      if (!adapter?.listApprovals) {
        setLoaded(true);
        return;
      }
      try {
        const next = await adapter.listApprovals(undefined, signal);
        if (!signal?.aborted) {
          setItems(next);
          setLoaded(true);
          setError("");
        }
      } catch (e) {
        if (!signal?.aborted) {
          setLoaded(true);
          setError(
            e instanceof Error
              ? e.message
              : "Couldn’t load approvals. Previous requests are kept.",
          );
        }
      }
    },
    [adapter],
  );
  useEffect(() => {
    setItems([]);
    setDecisions({});
    setLoaded(false);
    locks.current.clear();
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (document.visibilityState === "visible") await refresh(abort.signal);
      if (!abort.signal.aborted) timer = setTimeout(() => void poll(), 2000);
    };
    void poll();
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [refresh]);
  const load = useCallback(
    async (id: string) => {
      if (!adapter?.getApproval)
        throw new Error(
          "This Core cannot load the exact request. Update Core to review approvals.",
        );
      const request = await adapter.getApproval(id);
      merge(request);
      return request;
    },
    [adapter, merge],
  );
  const decide = async (id: string, approved: boolean) => {
    if (locks.current.has(id) || !adapter?.getApproval) return;
    locks.current.add(id);
    setDecisions((d) => ({ ...d, [id]: { submitting: true } }));
    try {
      // Re-read before submitting: stale cards must never authorize a changed or settled request.
      const request = await load(id);
      if (
        request.status !== "pending" ||
        Date.parse(request.expiresAt) <= Date.now()
      )
        return;
      await adapter.approve(id, approved);
      merge({
        ...request,
        status: approved ? "approved" : "denied",
        decidedAt: new Date().toISOString(),
      });
      await load(id);
      setDecisions((d) => ({ ...d, [id]: {} }));
    } catch {
      setDecisions((d) => ({
        ...d,
        [id]: {
          checking: true,
          error: "Decision status unknown · checking Core…",
        },
      }));
      try {
        const request = await load(id);
        setDecisions((d) => ({
          ...d,
          [id]:
            request.status === "pending"
              ? {
                  error:
                    "Core still reports this request pending. You can send your decision again.",
                }
              : {},
        }));
      } catch {
        setDecisions((d) => ({
          ...d,
          [id]: {
            checking: true,
            error:
              "Couldn’t confirm the decision. Check status before trying again.",
          },
        }));
      }
    } finally {
      locks.current.delete(id);
      setDecisions((d) => ({ ...d, [id]: { ...d[id], submitting: false } }));
      void refresh();
    }
  };
  const reconcile = async (id: string) => {
    try {
      await load(id);
      setDecisions((d) => ({ ...d, [id]: {} }));
    } catch {
      setDecisions((d) => ({
        ...d,
        [id]: {
          checking: true,
          error: "Core is unavailable. Your decision has not been repeated.",
        },
      }));
    }
  };
  return { items, decisions, error, loaded, refresh, load, decide, reconcile };
}
type ApprovalStore = ReturnType<typeof useApprovalStore>;
const ApprovalContext = createContext<ApprovalStore | null>(null);
export function ApprovalProvider({
  adapter,
  children,
}: {
  adapter: KozmoAdapter | null;
  children: ReactNode;
}) {
  const store = useApprovalStore(adapter);
  return (
    <ApprovalContext.Provider value={store}>
      {children}
    </ApprovalContext.Provider>
  );
}
export function useApprovals() {
  const store = useContext(ApprovalContext);
  if (!store) throw new Error("ApprovalProvider is required");
  return store;
}
export const isPendingApproval = (a: Approval) =>
  a.status === "pending" && Date.parse(a.expiresAt) > Date.now();
export function ApprovalCard({ id, s }: { id: string; s: WorkspaceState }) {
  const store = useApprovals();
  const request = store.items.find((a) => a.id === id);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const decision = store.decisions[id] ?? {};
  const load = store.load;
  useEffect(() => {
    let active = true;
    void load(id).catch((e: unknown) => {
      if (active)
        setError(
          e instanceof Error ? e.message : "Couldn’t load the exact request.",
        );
    });
    return () => {
      active = false;
    };
  }, [id, load]);
  useEffect(() => {
    if (request?.status !== "pending") return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [request?.status]);
  const seconds = request
    ? Math.max(0, Math.ceil((Date.parse(request.expiresAt) - now) / 1000))
    : 0;
  const status =
    request?.status === "pending" && !seconds ? "expired" : request?.status;
  const agent = s.data.agents.find((a) => a.id === request?.agentId);
  const parent = s.data.tasks.find((t) => t.id === request?.parentTaskId);
  const parentName = s.data.agents.find((a) => a.id === parent?.agentId)?.name;
  const payload = request?.payload;
  const main =
    payload?.command ||
    payload?.path ||
    payload?.url ||
    payload?.title ||
    payload?.action;
  const pending = status === "pending";
  return (
    <section
      className="kd-approval-card"
      data-approval-id={id}
      data-status={status}
      aria-labelledby={`approval-${id}`}
    >
      <div className="kd-approval-state">
        <ShieldCheck size={16} aria-hidden="true" />
        {decision.submitting
          ? "Sending decision…"
          : pending
            ? "Needs your approval"
            : status === "approved"
              ? "Approved once"
              : status === "denied"
                ? "Declined · Nothing ran"
                : status === "expired"
                  ? "Request expired · Nothing ran"
                  : "Review request"}
      </div>
      <h3 id={`approval-${id}`} tabIndex={-1}>
        {request
          ? `${request.agentName || agent?.name || "Bot"} wants to ${approvalAction(request.tool)}`
          : "Loading the exact request…"}
      </h3>
      {request ? (
        <>
          {s.adapter?.mode === "demo" && (
            <p className="kd-settings-note">
              Scripted request. Approving plays the next step; nothing is
              executed.
            </p>
          )}
          <p className="kd-approval-context">
            {parentName && `Requested by ${parentName} · `}
            {targetLabel(request.target)}
          </p>
          {main && (
            <pre className="kd-approval-command" tabIndex={0}>
              {main}
            </pre>
          )}
          {payload?.content && (
            <details>
              <summary>Proposed content</summary>
              <pre className="kd-approval-payload" tabIndex={0}>
                {payload.content}
              </pre>
            </details>
          )}
          <details>
            <summary>Exact request</summary>
            <pre className="kd-approval-payload" tabIndex={0}>
              {formatApprovalPayload(request.payload)}
            </pre>
          </details>
          <div className="kd-approval-footer">
            <span>
              {pending ? (
                <>
                  <Clock size={13} aria-hidden="true" />
                  Expires in {Math.floor(seconds / 60)}:
                  {String(seconds % 60).padStart(2, "0")}
                </>
              ) : status === "approved" ? (
                s.adapter?.mode === "demo" ? (
                  "Approved once. Nothing ran in this demo."
                ) : (
                  "Allowed once. View work for the execution outcome."
                )
              ) : status === "expired" ? (
                "Ask the bot for a new request."
              ) : (
                "The action wasn’t run."
              )}
            </span>
            {pending && (
              <div className="kd-approval-buttons">
                <button
                  className="kd-button"
                  disabled={decision.submitting || decision.checking}
                  onClick={() => void store.decide(id, false)}
                >
                  Decline
                </button>
                <button
                  className="kd-button primary"
                  disabled={decision.submitting || decision.checking}
                  onClick={() => void store.decide(id, true)}
                >
                  Approve once
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <p>
          {error ||
            "Decisions become available after Core returns the full request."}
        </p>
      )}
      {(error || decision.error) && (
        <p className="kd-error-text">
          {decision.error || error}{" "}
          <button
            className="kd-text-btn"
            onClick={() => {
              setError("");
              void store.reconcile(id);
            }}
          >
            Check status
          </button>
        </p>
      )}
    </section>
  );
}
export function ApprovalsInbox({ s }: { s: WorkspaceState }) {
  const store = useApprovals();
  const [history, setHistory] = useState(false);
  const items = store.items
    .filter((a) => (history ? !isPendingApproval(a) : isPendingApproval(a)))
    .sort((a, b) =>
      (b.createdAt ?? b.expiresAt).localeCompare(a.createdAt ?? a.expiresAt),
    );
  return (
    <div className="kd-page kd-approvals-page">
      <div className="kd-page-head">
        <div>
          <h1>Approvals</h1>
          <p>
            Review scripted requests. Approvals never run commands in this demo.
          </p>
        </div>
        <ShieldCheck size={24} />
      </div>
      <div
        className="kd-task-filters"
        role="group"
        aria-label="Approval status"
      >
        <button aria-pressed={!history} onClick={() => setHistory(false)}>
          Pending{" "}
          <strong>{store.items.filter(isPendingApproval).length}</strong>
        </button>
        <button aria-pressed={history} onClick={() => setHistory(true)}>
          History
        </button>
      </div>
      {store.error && (
        <p className="kd-error-text">
          {store.error}{" "}
          <button className="kd-text-btn" onClick={() => void store.refresh()}>
            Retry
          </button>
        </p>
      )}
      {!s.adapter?.listApprovals ? (
        <Empty
          title="Update Core to review approvals"
          description="This Core does not provide an approvals inbox."
        />
      ) : !store.loaded ? (
        <p aria-busy="true">Loading requests…</p>
      ) : !items.length ? (
        <Empty
          title={history ? "No past decisions" : "Nothing needs approval"}
          description={
            history
              ? "Settled requests stay here as a record."
              : "Requests appear here and in their originating chat or task."
          }
        />
      ) : (
        items.map((a) => (
          <div key={a.id} className="kd-inbox-item">
            <ApprovalCard id={a.id} s={s} />
            <div className="kd-inbox-links">
              <button
                className="kd-text-btn"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("kozmo:task", { detail: { id: a.taskId } }),
                  );
                  s.setView("Tasks");
                }}
              >
                Open task
              </button>
              {a.conversationId && (
                <button
                  className="kd-text-btn"
                  onClick={() => {
                    const c = s.data.conversations.find(
                      (c) => c.id === a.conversationId,
                    );
                    if (c) s.openChat(c);
                  }}
                >
                  Open conversation
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
export function ApprovalAttention({
  requests,
  onReview,
}: {
  requests: Approval[];
  onReview: (id: string) => void;
}) {
  if (!requests.length) return null;
  const first = requests[0];
  return (
    <div className="kd-attention-row">
      <AlertCircle size={17} aria-hidden="true" />
      <span>
        {first.agentName || "A bot"} needs approval
        {requests.length > 1 ? ` +${requests.length - 1}` : ""}
      </span>
      <button onClick={() => onReview(first.id)}>
        Review {first.tool === "shell_run" ? "command" : "request"}
      </button>
    </div>
  );
}
export function ApprovalCount() {
  const store = useApprovals();
  const count = store.items.filter(isPendingApproval).length;
  return count ? (
    <small className="kd-nav-attention-count">{count}</small>
  ) : null;
}
