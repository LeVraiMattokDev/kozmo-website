import { SearchDialog } from "./components";
import { useApprovals, isPendingApproval } from "./Approvals";
import { conversationMatch, conversationSort } from "./HomeChat";
import type { WorkspaceState, View } from "./useWorkspace";
export interface Command {
  id: string;
  label: string;
  keywords?: string;
  group: string;
  shortcut?: string;
  enabled?: boolean;
  disabledReason?: string;
  execute: () => void;
  snippet?: string;
}
export function CommandMenu({
  s,
  onClose,
  onHistory,
  onCollapse,
  onShortcuts,
  modifier,
}: {
  s: WorkspaceState;
  onClose: () => void;
  onHistory: () => void;
  onCollapse: () => void;
  onShortcuts: () => void;
  modifier: string;
}) {
  const approvals = useApprovals().items.filter(isPendingApproval);
  const commands: Command[] = [
    {
      id: "review",
      label: `Review ${approvals.length} ${approvals.length === 1 ? "approval" : "approvals"}`,
      group: "Suggested",
      keywords: "pending attention command allow decline",
      execute: () => s.setView("Approvals"),
    },
    {
      id: "new",
      label: `New chat with ${s.data.agents.find((a) => a.id === s.agentId)?.name || "Kozmo"}`,
      group: "Suggested",
      shortcut: `${modifier} N`,
      execute: () => s.newChat(s.agentId),
    },
    {
      id: "task",
      label: "New task",
      group: "Actions",
      keywords: "give bot task delegate",
      enabled: !!s.adapter?.startTask,
      disabledReason: !s.adapter?.startTask
        ? "Connect a task-capable Core"
        : undefined,
      execute: () => {
        location.hash = "/tasks/new";
        s.setView("Tasks");
      },
    },
    {
      id: "choose-model",
      label: "Change model",
      keywords: "picker AI provider this chat",
      group: "Actions",
      execute: () => window.dispatchEvent(new Event("kozmo:choose-model")),
    },
    {
      id: "history",
      label: "All conversations",
      group: "Actions",
      keywords: "history search chats",
      execute: onHistory,
    },
    {
      id: "setup",
      label: "Demo model settings",
      group: "Settings",
      keywords: "setup account api",
      execute: () => s.openSettings("Models & providers"),
    },
    ...[
      "Models & providers",
      "Appearance",
      "Tools & approvals",
      "Data & storage",
      "About",
    ].map((section) => ({
      id: `settings-${section}`,
      label: section,
      keywords:
        section === "Models & providers"
          ? "provider subscription subscriptions CLI key API Ollama model default"
          : "settings preferences",
      group: "Settings",
      execute: () => s.openSettings(section),
    })),
    {
      id: "theme",
      label: "Switch workspace theme",
      group: "Actions",
      keywords: "light dark appearance",
      execute: () => {
        try {
          const prefs = JSON.parse(
            localStorage.getItem("kozmo:preferences") || "{}",
          );
          localStorage.setItem(
            "kozmo:preferences",
            JSON.stringify({
              ...prefs,
              theme: prefs.theme === "light" ? "dark" : "light",
            }),
          );
          window.dispatchEvent(new Event("kozmo:preferences"));
        } catch {
          s.setNotice("Couldn’t save theme preferences.");
        }
      },
    },
    {
      id: "collapse",
      label: "Toggle sidebar",
      group: "Actions",
      shortcut: `${modifier} B`,
      execute: onCollapse,
    },
    {
      id: "keys",
      label: "Keyboard shortcuts",
      group: "Actions",
      keywords: "help keyboard",
      execute: onShortcuts,
    },
    ...[...s.data.conversations].sort(conversationSort).map((c) => ({
      id: `chat-${c.id}`,
      label: c.title,
      keywords: c.messages.map((m) => m.content).join(" "),
      snippet: c.messages.at(-1)?.content.slice(0, 95),
      group: "Conversations",
      execute: () => s.openChat(c),
    })),
    ...s.data.agents
      .filter((a) => !a.archived)
      .map((a) => ({
        id: `bot-${a.id}`,
        label: a.name,
        keywords: a.description,
        group: "Bots",
        execute: () => s.openAgent(a.id),
      })),
    ...s.data.tasks.map((t) => ({
      id: `task-${t.id}`,
      label: t.prompt,
      keywords: `${t.agentId} ${t.status}`,
      group: "Tasks",
      execute: () => {
        location.hash = `/tasks/${t.id}`;
        s.setView("Tasks");
      },
    })),
    ...(
      [
        "Tasks",
        "Approvals",
        "Projects",
        "Memory",
        "Automations",
        "Tools",
        "Agents",
      ] as View[]
    ).map((view) => ({
      id: `view-${view}`,
      label: view === "Agents" ? "Manage bots" : view,
      group: "Navigation",
      execute: () => s.setView(view),
    })),
  ];
  return (
    <SearchDialog
      onClose={onClose}
      items={commands.map((c) => ({ ...c, type: c.group }))}
      onSelect={(id, _type, query) => {
        const command = commands.find((c) => c.id === id);
        if (!command || command.enabled === false) return;
        onClose();
        requestAnimationFrame(() => {
          command.execute();
          const conversation = id.startsWith("chat-")
            ? s.data.conversations.find((c) => c.id === id.slice(5))
            : undefined;
          const match =
            conversation && query?.trim()
              ? conversationMatch(conversation, query)
              : undefined;
          requestAnimationFrame(() => {
            if (match)
              window.dispatchEvent(
                new CustomEvent("kozmo:message", { detail: { id: match.id } }),
              );
            else {
              const heading = document.querySelector<HTMLElement>(
                "#workspace-main h1, #workspace-main h2",
              );
              heading?.setAttribute("tabindex", "-1");
              heading?.focus();
            }
          });
        });
      }}
    />
  );
}
