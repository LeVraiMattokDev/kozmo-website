import { useEffect, useState } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  MoreHorizontal,
  Pin,
  Plus,
} from "lucide-react";
import type { Agent } from "@kozmo/types";
import type { WorkspaceState } from "./useWorkspace";
import { AgentAvatar } from "./components";

export function BotList({
  s,
  onOpen,
}: {
  s: WorkspaceState;
  onOpen?: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const bots = s.data.agents
    .filter((agent) => !agent.archived)
    .sort(
      (a, b) =>
        Number(!!b.favorite) - Number(!!a.favorite) ||
        (a.order ?? 0) - (b.order ?? 0),
    );
  useEffect(() => {
    const dismiss = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      document
        .querySelectorAll<HTMLDetailsElement>(".kd-bot-list-menu[open]")
        .forEach((menu) => {
          if (
            event instanceof KeyboardEvent ||
            !menu.contains(event.target as Node)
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
  const move = async (agent: Agent, direction: number) => {
    if (pending || !s.adapter?.reorderAgents) return;
    const group = bots.filter((bot) => bot.favorite === agent.favorite);
    const next = group[group.indexOf(agent) + direction];
    if (!next) return;
    const order = bots.map((bot) => bot.id);
    const from = order.indexOf(agent.id),
      to = order.indexOf(next.id);
    [order[from], order[to]] = [order[to], order[from]];
    setPending(true);
    setError("");
    try {
      await s.adapter.reorderAgents(order);
      await s.refresh();
    } catch {
      setError("Couldn't save bot order. Try again.");
    } finally {
      setPending(false);
    }
  };
  const activity = (agent: Agent) => {
    const tasks = s.data.tasks.filter((task) => task.agentId === agent.id);
    const approval = tasks.filter(
      (task) => task.status === "awaiting_approval",
    ).length;
    const running = tasks.filter(
      (task) => task.status === "running" || task.status === "queued",
    ).length;
    return approval
      ? `${approval} approval${approval > 1 ? "s" : ""}`
      : running
        ? `${running} running`
        : "";
  };
  const preview = (agent: Agent) => {
    const last = [...s.data.conversations]
      .filter((conversation) => conversation.agentId === agent.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
      ?.messages.at(-1)?.content;
    return (
      last
        ?.replace(/[*_`#>[\]()]/g, "")
        .replace(/\s+/g, " ")
        .slice(0, 80) ||
      agent.description ||
      "General-purpose bot"
    );
  };
  const open = (agent: Agent) => {
    s.openAgent(agent.id);
    onOpen?.();
  };
  const menu = (agent: Agent) => (
    <details
      className="kd-bot-list-menu"
      onToggle={(event) => {
        if (!event.currentTarget.open) return;
        const menu = event.currentTarget.querySelector<HTMLElement>(
          ".kd-bot-list-actions",
        );
        if (!menu) return;
        const rect = event.currentTarget.getBoundingClientRect();
        menu.style.left = `${Math.min(rect.left, window.innerWidth - 192)}px`;
        menu.style.top = `${Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - menu.offsetHeight - 8))}px`;
      }}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("button"))
          event.currentTarget.open = false;
      }}
    >
      <summary className="kd-icon-btn" aria-label={`Actions for ${agent.name}`}>
        <MoreHorizontal size={16} />
      </summary>
      <div className="kd-bot-list-actions">
        <button
          type="button"
          onClick={() => {
            s.newChat(agent.id);
            onOpen?.();
          }}
        >
          <Plus size={14} />
          New chat
        </button>
        <button
          type="button"
          onClick={() => {
            s.openBotSettings(agent.id, "Profile");
            onOpen?.();
          }}
        >
          Bot settings
        </button>
        <button
          type="button"
          onClick={() => {
            s.openBotSettings(agent.id, "Memory");
            onOpen?.();
          }}
        >
          View memory
        </button>
        <button
          type="button"
          onClick={() =>
            void s.save("agents", { ...agent, favorite: !agent.favorite })
          }
        >
          <Pin size={14} />
          {agent.favorite ? "Unpin" : "Pin"}
        </button>
        <button
          type="button"
          disabled={
            pending ||
            !s.adapter?.reorderAgents ||
            bots.filter((bot) => bot.favorite === agent.favorite)[0]?.id ===
              agent.id
          }
          onClick={() => void move(agent, -1)}
        >
          <ArrowUp size={14} />
          Move up
        </button>
        <button
          type="button"
          disabled={
            pending ||
            !s.adapter?.reorderAgents ||
            bots.filter((bot) => bot.favorite === agent.favorite).at(-1)?.id ===
              agent.id
          }
          onClick={() => void move(agent, 1)}
        >
          <ArrowDown size={14} />
          Move down
        </button>
        <button
          type="button"
          onClick={() =>
            void s.save("agents", {
              ...agent,
              id: crypto.randomUUID(),
              name: `${agent.name} copy`.slice(0, 48),
              favorite: false,
              order: Math.max(0, ...bots.map((bot) => bot.order || 0)) + 1,
            })
          }
        >
          <Copy size={14} />
          Duplicate
        </button>
        <button
          type="button"
          onClick={() => void s.save("agents", { ...agent, archived: true })}
        >
          <Archive size={14} />
          Archive bot
        </button>
      </div>
    </details>
  );
  const current = ["Chats", "Home"].includes(s.view) ? s.agentId : "";
  return (
    <div className="kd-bot-list">
      <div className="kd-bot-list-label">Bots</div>
      <div className="kd-bot-rows">
        {bots.map((agent) => (
          <div
            className="kd-bot-row"
            key={agent.id}
            data-activity={activity(agent) ? "active" : undefined}
          >
            <button
              type="button"
              className="kd-bot-row-open"
              aria-current={current === agent.id ? "page" : undefined}
              onClick={() => open(agent)}
              aria-label={agent.name}
              title={`${agent.name} · ${activity(agent) || preview(agent)}`}
            >
              <AgentAvatar id={agent.id} kind={agent.avatar} size={32} />
              <span className="kd-bot-row-copy">
                <strong>
                  <span>{agent.name}</span>
                  {agent.favorite && <Pin size={10} aria-label="Pinned" />}
                </strong>
                <small>{preview(agent)}</small>
              </span>
              {activity(agent) && (
                <span className="kd-bot-status-badge" title={activity(agent)}>
                  {activity(agent)}
                </span>
              )}
            </button>
            {menu(agent)}
          </div>
        ))}
      </div>
      {!bots.length && <p className="kd-settings-note">No bots yet.</p>}
      <button
        type="button"
        className="kd-bot-create-button"
        aria-label="New bot"
        title="New bot"
        onClick={() => {
          s.setView("Agents");
          s.setCreatingAgent(true);
          onOpen?.();
        }}
      >
        <Plus size={15} />
        <span>{bots.length ? "New bot" : "Create your first bot"}</span>
      </button>
      {error && (
        <p className="kd-error-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
