"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, Search, Plus, Pin, Pencil, Trash2 } from "lucide-react";
import type { Conversation, Message } from "@kozmo/types";
import { AgentAvatar, Composer, Dialog, Empty } from "./components";
import { ChatMessage } from "./MessageList";
import {
  ApprovalCard,
  ApprovalAttention,
  isPendingApproval,
  useApprovals,
} from "./Approvals";
import type { WorkspaceState } from "./useWorkspace";
import { modelForSelection, modelSelectable } from "./useModels";
import { SearchMatch } from "./SearchMatch";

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
  const selectedModel = modelForSelection(s.model, s.models);
  const needsSetup =
    s.modelCatalog.loaded && (!s.model || !modelSelectable(selectedModel));
  const noneReady = !s.models.some(modelSelectable);
  const unchosen = !s.model;
  const suggested =
    s.models.find((m) => m.availability === "available") ??
    s.models.find(modelSelectable);
  return (
    <div className="kd-composer-group">
      {needsSetup && (
        <div className="kd-chat-readiness">
          <div>
            <strong>
              {noneReady
                ? "Connect AI to start chatting"
                : unchosen
                  ? "Choose your first model"
                  : "Choose an available model"}
            </strong>
            <p>
              {noneReady
                ? "Write your message now. Your draft stays here while you connect."
                : unchosen
                  ? "Your AI is connected. Choose a workspace default to start chatting."
                  : selectedModel?.reason ||
                    "This saved model is unavailable. Connect it again or choose another model."}
            </p>
          </div>
          <button
            className="kd-button primary"
            onClick={() => {
              if (unchosen && suggested) {
                void s.modelCatalog
                  .setDefault(suggested.id)
                  .catch((error: unknown) =>
                    s.setError(
                      error instanceof Error
                        ? error.message
                        : "Couldn't save the default model. Try again.",
                    ),
                  );
              } else s.openSettings("Models & providers");
            }}
          >
            {noneReady
              ? "Connect AI"
              : unchosen && suggested
                ? `Use ${suggested.label}`
                : "Repair model"}
          </button>
        </div>
      )}
      <Composer
        compact={!hero}
        hero={hero}
        value={s.prompt}
        onChange={s.setPrompt}
        onSend={() => {
          if (needsSetup) s.openSettings("Models & providers");
          else (onSend ?? (() => void s.send()))();
        }}
        busy={s.busy && s.activeConversationId === s.conversationId}
        onStop={s.stop}
        agents={s.data.agents.filter((a) => !a.archived)}
        agentId={s.agentId}
        onAgent={(id) => s.openAgent(id)}
        attachmentsSupported={s.capabilities.includes("attachments")}
        model={s.model}
        onModel={s.changeModel}
        files={s.files}
        onFiles={s.setFiles}
        mode={s.adapter?.mode || "demo"}
        agentMode={s.agentMode}
        onAgentMode={s.setAgentMode}
        agentTools={toolsAvailable ? (agent?.tools ?? []) : []}
        agentPicker
        models={s.models.map((m) => m.id)}
        modelCatalog={s.models}
        providers={s.data.providers}
        inheritedModel={agent?.model || s.workspaceDefault}
        modelSource={s.modelSource}
        onConnectAI={() => s.openSettings("Models & providers")}
        onRefreshModels={s.modelCatalog.refresh}
        onSaveBotDefault={async (id) => {
          if (!agent) throw new Error("Select a bot first.");
          if (!(await s.save("agents", { ...agent, model: id })))
            throw new Error("Couldn’t save this bot’s default. Try again.");
          await s.modelCatalog.reload();
          s.setNotice(`Saved ${agent.name}’s default model`);
        }}
        recentScope={s.coreUrl || "demo"}
        onCommand={(command) => {
          if (command === "new") s.newChat(s.agentId);
          if (command === "search")
            window.dispatchEvent(new Event("kozmo:search"));
          if (command === "tools") s.setAgentMode(!s.agentMode);
          if (command === "model")
            window.dispatchEvent(new Event("kozmo:choose-model"));
          if (command === "stop") s.stop();
          if (command === "help")
            window.dispatchEvent(new Event("kozmo:shortcuts"));
        }}
        canDelegate={!!agent?.delegation?.enabled}
        delegateAgentIds={agent?.delegation?.agentIds}
        stopping={s.stopping}
      />
    </div>
  );
}
const starters: Record<string, string[]> = {
  kozmo: ["Coordinate the team", "Research a decision", "Try an approval"],
  atlas: ["Review code", "Check this computer", "Plan a change"],
  ada: ["Compare options", "Check a claim", "Summarize sources"],
  muse: ["Improve a draft", "Write an update", "Find a clearer title"],
};
function Landing({ s, onSend }: { s: WorkspaceState; onSend: () => void }) {
  const agent = s.data.agents.find((a) => a.id === s.agentId);
  const root = useRef<HTMLDivElement>(null);
  const requests = useApprovals().items.filter(
    (a) => a.agentId === s.agentId && isPendingApproval(a),
  );
  const fill = (text: string) => {
    s.setPrompt(
      text === "Coordinate the team"
        ? "Plan a project launch. Delegate research to Ada, implementation to Atlas and a launch draft to Muse."
        : text === "Try an approval" || text === "Check this computer"
          ? "Run a command to check free disk space and memory on this computer."
          : text,
    );
    if (!window.matchMedia("(pointer: coarse)").matches)
      requestAnimationFrame(() =>
        root.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus(),
      );
  };
  return (
    <div className="kd-landing" ref={root}>
      <div className="kd-landing-bot">
        <AgentAvatar id={agent?.id} kind={agent?.avatar} size={72} />
        <h1>{agent?.name || "Kozmo"}</h1>
        <p>
          {agent?.greeting ||
            (agent?.id === "kozmo"
              ? "Tell me the goal. I’ll coordinate your team."
              : agent?.description || "Choose a bot to start a conversation.")}
        </p>
      </div>
      <WorkspaceComposer s={s} onSend={onSend} hero />
      <div className="kd-landing-pills">
        {(
          agent?.starters ??
          (s.agentMode
            ? starters[agent?.id || ""]
            : [
                "Help me plan a goal",
                "Review this text",
                "Explain a concept",
              ]) ?? [
            "Help me plan a goal",
            "Explain something",
            "Improve a draft",
          ]
        ).map((text) => (
          <button key={text} onClick={() => fill(text)}>
            {text}
          </button>
        ))}
      </div>
      {requests.length > 0 && (
        <button className="kd-text-btn" onClick={() => s.setView("Approvals")}>
          {agent?.name} needs approval · Review
        </button>
      )}
      {s.adapter?.mode === "demo" && (
        <p className="kd-landing-note">
          Scripted demo. No live model, tools or commands.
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

export function ConversationActions({
  s,
  conversation: c,
}: {
  s: WorkspaceState;
  conversation: Conversation;
}) {
  const [action, setAction] = useState<"rename" | "delete" | null>(null);
  const [title, setTitle] = useState(c.title);
  const [saving, setSaving] = useState(false);
  const running =
    (s.busy && s.activeConversationId === c.id) ||
    s.data.tasks.some(
      (t) =>
        t.conversationId === c.id &&
        ["queued", "running", "awaiting_approval"].includes(t.status),
    );
  return (
    <>
      <div className="kd-conversation-actions">
        <button
          className="kd-icon-btn"
          aria-label={`${c.pinned ? "Unpin" : "Pin"} ${c.title}`}
          disabled={!!running}
          onClick={() =>
            void s.save("conversations", { ...c, pinned: !c.pinned })
          }
        >
          <Pin size={14} />
        </button>
        <button
          className="kd-icon-btn"
          aria-label={`Rename ${c.title}`}
          disabled={!!running}
          onClick={() => {
            setTitle(c.title);
            setAction("rename");
          }}
        >
          <Pencil size={14} />
        </button>
        <button
          className="kd-icon-btn"
          aria-label={`Delete ${c.title}`}
          disabled={!!running}
          onClick={() => setAction("delete")}
        >
          <Trash2 size={14} />
        </button>
      </div>
      {action && (
        <Dialog
          title={
            action === "rename" ? "Rename conversation" : "Delete conversation?"
          }
          onClose={() => {
            if (!saving) setAction(null);
          }}
        >
          {action === "rename" ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                if (
                  await s.save("conversations", { ...c, title: title.trim() })
                )
                  setAction(null);
                setSaving(false);
              }}
            >
              <label className="kd-field">
                Conversation name
                <input
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  required
                />
              </label>
              <div className="kd-dialog-actions">
                <button
                  type="button"
                  className="kd-button"
                  onClick={() => setAction(null)}
                >
                  Cancel
                </button>
                <button
                  className="kd-button primary"
                  disabled={saving || !title.trim()}
                >
                  {saving ? "Saving…" : "Save name"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <p>
                This removes the chat history. Files and actions already
                completed stay in place.
              </p>
              <div className="kd-dialog-actions">
                <button
                  autoFocus
                  className="kd-button"
                  disabled={saving}
                  onClick={() => setAction(null)}
                >
                  Cancel
                </button>
                <button
                  className="kd-button danger"
                  disabled={saving || !!running}
                  onClick={async () => {
                    setSaving(true);
                    if (await s.remove("conversations", c.id)) {
                      if (s.conversationId === c.id) s.newChat(c.agentId);
                      setAction(null);
                    }
                    setSaving(false);
                  }}
                >
                  Delete conversation
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
export const conversationSort = (a: Conversation, b: Conversation) =>
  Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt);
export function conversationMatch(c: Conversation, query: string) {
  const q = query.toLowerCase().trim();
  return c.messages.find((m) => m.content.toLowerCase().includes(q));
}
export function ConversationHistory({
  s,
  onClose,
}: {
  s: WorkspaceState;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState(s.agentId);
  const conversations = [...s.data.conversations]
    .filter(
      (c) =>
        (!scope || c.agentId === scope) &&
        (!query.trim() ||
          c.title.toLowerCase().includes(query.toLowerCase()) ||
          !!conversationMatch(c, query)),
    )
    .sort(conversationSort);
  return (
    <Dialog title="Conversations" onClose={onClose} wide>
      <div className="kd-history-search">
        <div className="kd-search-input">
          <Search size={17} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles and messages…"
            aria-label="Search conversations"
          />
        </div>
        <select
          aria-label="Conversation bot filter"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
        >
          <option value="">All bots</option>
          {s.data.agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>
      <div className="kd-conversation-list">
        {conversations.map((c) => {
          const match = query.trim() ? conversationMatch(c, query) : undefined;
          const text =
            match?.content || c.messages.at(-1)?.content || "No messages";
          const at = Math.max(
            0,
            text.toLowerCase().indexOf(query.toLowerCase()) - 35,
          );
          return (
            <div key={c.id}>
              <button
                className="kd-conversation-open"
                onClick={() => {
                  s.openChat(c);
                  onClose();
                  if (match)
                    window.dispatchEvent(
                      new CustomEvent("kozmo:message", {
                        detail: { id: match.id },
                      }),
                    );
                }}
              >
                <AgentAvatar id={c.agentId} size={28} />
                <span>
                  <strong>
                    {c.pinned && <Pin size={12} />}{" "}
                    <SearchMatch text={c.title} query={query} />
                  </strong>
                  <small>
                    <SearchMatch
                      text={text.slice(at, at + 120)}
                      query={query}
                    />
                  </small>
                  <time dateTime={c.updatedAt}>
                    {new Date(c.updatedAt).toLocaleDateString()}
                  </time>
                </span>
              </button>
              <ConversationActions s={s} conversation={c} />
            </div>
          );
        })}
      </div>
      {!conversations.length && (
        <Empty
          title={query ? "No matching conversations" : "No conversations yet"}
          description={
            query
              ? "Try a word from a reply or choose All bots."
              : "Start a new chat with this bot."
          }
        >
          <button
            className="kd-button"
            onClick={() => {
              s.newChat(scope || s.agentId);
              onClose();
            }}
          >
            <Plus size={15} />
            New chat
          </button>
        </Empty>
      )}
    </Dialog>
  );
}
export function Chats({ s }: { s: WorkspaceState }) {
  const agent = s.data.agents.find((a) => a.id === s.agentId);
  const c = s.data.conversations.find((c) => c.id === s.conversationId);
  const scroll = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const [unread, setUnread] = useState(false);
  const [retry, setRetry] = useState<Message | null>(null);
  const approvals = useApprovals();
  const requests = approvals.items.filter(
    (a) => a.conversationId === c?.id && !!c && isPendingApproval(a),
  );
  const jump = () => {
    following.current = true;
    const el = scroll.current;
    if (el) el.scrollTop = el.scrollHeight;
    setUnread(false);
  };
  useLayoutEffect(() => {
    const el = scroll.current;
    if (!el) return;
    const saved = s.scrollPositions.current.get(c?.id || "");
    el.scrollTop = saved ?? el.scrollHeight;
    following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setUnread(false);
    return () => {
      if (c) s.scrollPositions.current.set(c.id, el.scrollTop);
    };
  }, [c?.id]);
  useLayoutEffect(() => {
    jump();
  }, [s.sendRevision]);
  useEffect(() => {
    const el = scroll.current;
    const child = content.current;
    if (!el || !child) return;
    const resize = new ResizeObserver(() => {
      if (following.current) el.scrollTop = el.scrollHeight;
      else setUnread(true);
    });
    resize.observe(child);
    resize.observe(el);
    return () => resize.disconnect();
  }, [c?.id]);
  useEffect(() => {
    const move = (event: Event) => {
      const id = (event as CustomEvent<{ id: string }>).detail.id;
      requestAnimationFrame(() => {
        const node = document.getElementById(`message-${id}`);
        if (node) {
          following.current = false;
          node.scrollIntoView({ block: "center" });
          node.setAttribute("tabindex", "-1");
          node.focus({ preventScroll: true });
        }
      });
    };
    window.addEventListener("kozmo:message", move);
    return () => window.removeEventListener("kozmo:message", move);
  }, []);
  const review = (id: string) => {
    const card = content.current?.querySelector<HTMLElement>(
      `[data-approval-id="${id}"]`,
    );
    if (card) {
      following.current = false;
      card.scrollIntoView({ block: "center" });
      card.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
    } else s.setView("Approvals");
  };
  const send = () => {
    following.current = true;
    void s.send();
    requestAnimationFrame(jump);
  };
  const reuse = (text: string) => {
    s.setPrompt(text);
    if (!window.matchMedia("(pointer: coarse)").matches)
      requestAnimationFrame(() =>
        scroll.current?.parentElement
          ?.querySelector<HTMLTextAreaElement>(".kd-composer textarea")
          ?.focus(),
      );
  };
  return (
    <div className="kd-chat" data-motion-panel>
      <span className="kd-interaction-sr" role="status">
        {requests.length
          ? `${requests[0].agentName || "A bot"} needs your approval`
          : s.stopping
            ? "Stopping bot and delegated work"
            : s.busy && s.activeConversationId === c?.id
              ? c?.messages.at(-1)?.content
                ? "Writing reply"
                : "Waiting for model"
              : c?.messages.at(-1)?.status === "cancelled"
                ? "Response stopped; partial reply kept"
                : c?.messages.at(-1)?.status === "failed"
                  ? "The reply could not finish; your message is kept"
                  : ""}
      </span>
      <div
        className="kd-chat-scroll"
        ref={scroll}
        onScroll={(e) => {
          const el = e.currentTarget;
          following.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          if (c) s.scrollPositions.current.set(c.id, el.scrollTop);
          setUnread(!following.current);
        }}
      >
        <div className="kd-chat-transcript" ref={content}>
          {c?.messages.length ? (
            <>
              <h1 className="kd-visually-hidden">{c.title}</h1>
              {c.messages.map((m, i) => (
                <ChatMessage
                  key={m.id}
                  s={s}
                  message={m}
                  agent={agent}
                  last={i === c.messages.length - 1}
                  onRetry={setRetry}
                  onReuse={reuse}
                />
              ))}
            </>
          ) : (
            <Landing s={s} onSend={send} />
          )}
          {requests
            .filter(
              (a) =>
                !c?.messages.some(
                  (m) =>
                    m.id === a.assistantMessageId ||
                    m.taskId === a.taskId ||
                    m.activities?.some((t) => t.approvalId === a.id),
                ),
            )
            .map((a) => (
              <ApprovalCard key={a.id} id={a.id} s={s} />
            ))}
        </div>
      </div>
      {!!c?.messages.length && (
        <div className="kd-chat-composer">
          {unread && (
            <button className="kd-jump-latest kd-button" onClick={jump}>
              <ArrowDown size={14} />
              Jump to latest
            </button>
          )}
          <ApprovalAttention requests={requests} onReview={review} />
          {s.busy && s.activeConversationId !== c.id && (
            <p className="kd-background-run">
              A reply is running in another chat.{" "}
              <button
                className="kd-text-btn"
                onClick={() => {
                  const active = s.data.conversations.find(
                    (x) => x.id === s.activeConversationId,
                  );
                  if (active) s.openChat(active);
                }}
              >
                View reply
              </button>
            </p>
          )}
          <WorkspaceComposer s={s} onSend={send} />
          <p className="kd-composer-note">
            {s.stopping
              ? "Stopping bot and delegated work…"
              : s.busy && s.activeConversationId === c.id
                ? "Draft for your next message · Stop keeps the partial reply"
                : "Use Send on touch · Enter sends on desktop · / for actions"}
          </p>
        </div>
      )}
      {retry && (
        <Dialog title="Generate another answer?" onClose={() => setRetry(null)}>
          <p>
            {retry.activities?.length || retry.taskId
              ? "A new attempt may repeat actions. Changes already made stay in place. The earlier answer and work are kept."
              : "Your earlier answer stays in this conversation."}
          </p>
          <div className="kd-dialog-actions">
            <button
              className="kd-button"
              autoFocus
              onClick={() => setRetry(null)}
            >
              Cancel
            </button>
            <button
              className="kd-button primary"
              onClick={() => {
                const i = c?.messages.findIndex((m) => m.id === retry.id) ?? -1;
                const user = c?.messages
                  .slice(0, i)
                  .reverse()
                  .find((m) => m.role === "user");
                setRetry(null);
                if (user) {
                  following.current = true;
                  void s.send(user.content);
                }
              }}
            >
              Generate another answer
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
