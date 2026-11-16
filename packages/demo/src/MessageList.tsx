import React, { memo, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { FileText, RotateCcw, CornerUpLeft } from "lucide-react";
import type { Agent, Message, TaskRun } from "@kozmo/types";
import { AgentAvatar, CopyButton } from "./components";
import { TurnWork, turnTasks } from "./ToolTrail";
import { ApprovalCard, isPendingApproval, useApprovals } from "./Approvals";
import type { WorkspaceState } from "./useWorkspace";
import { modelLabel as friendlyModelLabel } from "./useModels";

function extractText(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node))
    return extractText(node.props.children);
  return "";
}
const markdownComponents: Components = {
  pre: ({ children }) => {
    const child = React.Children.toArray(children).find(
      React.isValidElement,
    ) as React.ReactElement<{ className?: string }> | undefined;
    const language =
      child?.props.className?.match(/language-([^\s]+)/)?.[1] || "Code";
    return (
      <div className="kd-code-block">
        <div className="kd-code-head">
          <span>{language}</span>
          <CopyButton
            text={extractText(children).replace(/\n$/, "")}
            label="Copy code"
          />
        </div>
        <pre tabIndex={0}>{children}</pre>
      </div>
    );
  },
  table: ({ children }) => (
    <div className="kd-table-wrap">
      <div className="kd-table-hint">Scroll to view the full table</div>
      <div
        className="kd-table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Answer table"
      >
        <table>{children}</table>
      </div>
    </div>
  ),
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};
/** Stable renderer types keep selection, code scroll and copy feedback through polling/draft updates. */
export const MarkdownBody = memo(function MarkdownBody({
  content,
}: {
  content: string;
}) {
  return (
    <div className="kd-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});
export function messageOutcome(m: Message, task?: TaskRun) {
  if (task?.outcomeReason === "declined" || m.error?.code === "APPROVAL_DENIED")
    return "Command declined. Nothing ran.";
  if (task?.outcomeReason === "expired" || m.error?.code === "APPROVAL_EXPIRED")
    return "This request expired. Nothing ran.";
  if (task?.outcomeReason === "interrupted")
    return "Stopped when Core restarted. Completed actions are kept.";
  if (m.status === "cancelled")
    return m.content
      ? "Stopped. The partial reply is kept."
      : "Stopped before a reply was produced.";
  if (m.status === "failed")
    return (
      m.error?.message ||
      task?.error ||
      "The provider couldn’t finish this reply. Your message is kept."
    );
  return "";
}
function UserText({ content }: { content: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = content.length > 1200 || content.split("\n").length > 10;
  return (
    <>
      <div
        className={`kd-user-text ${long && !expanded ? "is-collapsed" : ""}`}
      >
        {content}
      </div>
      {long && (
        <button className="kd-text-btn" onClick={() => setExpanded((x) => !x)}>
          {expanded ? "Show less" : "Show full message"}
        </button>
      )}
    </>
  );
}
function WaitingReply({ message, label }: { message: Message; label: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="kd-reply-waiting">
      {label}{" "}
      <span className="kd-reply-elapsed">
        {Math.max(0, Math.floor((now - Date.parse(message.createdAt)) / 1000))}s
      </span>
    </p>
  );
}
export function ChatMessage({
  s,
  message: m,
  agent,
  last,
  onRetry,
  onReuse,
}: {
  s: WorkspaceState;
  message: Message;
  agent?: Agent;
  last: boolean;
  onRetry: (m: Message) => void;
  onReuse: (text: string) => void;
}) {
  const approvals = useApprovals();
  const tasks = turnTasks(m, s.data.tasks);
  const root = tasks.find(
    (t) => !t.parentId || !tasks.some((p) => p.id === t.parentId),
  );
  const ids = new Set(tasks.map((t) => t.id));
  const requests = approvals.items.filter(
    (a) =>
      a.assistantMessageId === m.id ||
      ids.has(a.taskId) ||
      m.activities?.some((t) => t.approvalId === a.id),
  );
  const outcome = messageOutcome(m, root);
  const provenance = m.modelProvenance;
  const model = provenance?.effectiveId;
  const modelLabel = model?.endsWith("/default")
    ? ({
        codex: "Codex · account default",
        claude: "Claude Code · account default",
        gemini: "Gemini CLI · account default",
      }[model.split("/")[0]] ?? model)
    : model
      ? friendlyModelLabel(model, s.models)
      : undefined;
  return (
    <article
      id={`message-${m.id}`}
      className={`kd-message ${m.role}`}
      data-message-id={m.id}
    >
      <div className="kd-message-body">
        <header className="kd-message-author">
          {m.role === "assistant" && (
            <AgentAvatar id={agent?.id} kind={agent?.avatar} size={24} />
          )}
          <strong>{m.role === "user" ? "You" : agent?.name || "Bot"}</strong>
          <time
            dateTime={m.createdAt}
            title={new Date(m.createdAt).toLocaleString()}
          >
            {new Date(m.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </time>
        </header>
        {m.role === "assistant" && <TurnWork s={s} message={m} tasks={tasks} />}
        {requests.filter(isPendingApproval).map((a) => (
          <ApprovalCard key={a.id} id={a.id} s={s} />
        ))}
        {m.role === "user" ? (
          <UserText content={m.content} />
        ) : m.content ? (
          <MarkdownBody content={m.content} />
        ) : null}
        {m.role === "assistant" &&
          m.status === "streaming" &&
          !m.content &&
          !requests.some(isPendingApproval) && (
            <WaitingReply
              message={m}
              label={
                tasks.some((t) => t.parentId) &&
                tasks
                  .filter((t) => t.parentId)
                  .every((t) =>
                    [
                      "completed",
                      "failed",
                      "cancelled",
                      "interrupted",
                    ].includes(t.status),
                  )
                  ? `${agent?.name || "Bot"} is bringing the results together…`
                  : `Waiting for ${provenance?.providerId === "claude" ? "Claude Code" : provenance?.providerId === "codex" ? "Codex" : agent?.name || "the model"}…`
              }
            />
          )}
        {m.attachments?.map((f) => (
          <span key={f.id} className="kd-message-file">
            <FileText size={13} />
            {f.name}
          </span>
        ))}
        {outcome && (
          <p
            className={`kd-turn-outcome ${m.status === "failed" && !["declined", "expired"].includes(root?.outcomeReason || "") ? "has-error" : ""}`}
          >
            {outcome}
            {m.error?.code && !m.error.code.startsWith("APPROVAL_") && (
              <small>{m.error.code}</small>
            )}
            {m.error?.providerId &&
              /^(MODEL_|PROVIDER_|CLI_)/.test(m.error.code) && (
                <button
                  className="kd-text-btn"
                  onClick={() => s.openSettings("Models & providers")}
                >
                  Open provider
                </button>
              )}
          </p>
        )}
        {modelLabel && provenance && (
          <p
            className="kd-answer-model"
            title={`${model} · Requested: ${provenance.requestedId}; resolved from ${provenance.inheritedFrom}`}
          >
            {modelLabel}
          </p>
        )}
        <div className={`kd-message-actions ${outcome ? "is-visible" : ""}`}>
          {m.content && (
            <CopyButton
              text={m.content}
              label={m.role === "user" ? "Copy prompt" : "Copy reply"}
            />
          )}
          {m.role === "user" && (
            <button
              className="kd-message-action"
              onClick={() => onReuse(m.content)}
            >
              <CornerUpLeft size={14} />
              Reuse prompt
            </button>
          )}
          {m.role === "assistant" && last && m.status !== "streaming" && (
            <button
              className="kd-message-action"
              disabled={s.busy}
              onClick={() => onRetry(m)}
            >
              <RotateCcw size={14} />
              Try again
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
