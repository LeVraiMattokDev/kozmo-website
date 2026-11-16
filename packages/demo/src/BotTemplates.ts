import type { Agent } from "@kozmo/types";
export const botTemplates = [
  {
    id: "chief",
    name: "Chief of staff",
    role: "Planning and coordination",
    avatar: "general",
    tools: ["web_search", "web_fetch", "file_read", "file_list", "text_search"],
    instructions:
      "Own the user's goal. Build a practical plan, delegate bounded work only to the selected specialists, review their output, and return one useful result. Explain tradeoffs and ask before risky actions. Keep delegation within the configured limits.",
    starter: "Help me plan this week around these priorities: …",
    note: "Search, workspace reads, and bounded delegation to the specialists you select. No terminal or file writes.",
  },
  {
    id: "coder",
    name: "Coder",
    role: "Code and servers",
    avatar: "code",
    tools: ["file_read", "file_list", "text_search", "shell_run"],
    instructions:
      "Review code, explain changes, and use the configured terminal target when needed. Ask before commands or writes. Check the relevant files before proposing a change and verify the result. Keep changes focused.",
    starter: "Review this code for bugs and propose a fix: …",
    note: "Workspace reads and Terminal. Commands ask first; writing files is opt-in.",
  },
  {
    id: "researcher",
    name: "Researcher",
    role: "Evidence and research",
    avatar: "research",
    tools: ["web_search", "web_fetch"],
    instructions:
      "Find dated primary sources. Separate evidence from inference and cite the source URLs. Compare alternatives fairly and state uncertainty. Ask a focused question when the research goal is unclear.",
    starter: "Compare these options and cite primary sources: …",
    note: "Web search and page reading. Live Browser and Terminal are off.",
  },
  {
    id: "writer",
    name: "Writer",
    role: "Writing and editing",
    avatar: "writing",
    tools: [],
    instructions:
      "Preserve the user's voice and meaning. Ask about the audience and purpose when needed. Write clearly and show significant edits. Avoid invented facts and explain choices that change the meaning.",
    starter: "Edit this draft for clarity while keeping my voice: …",
    note: "Conversation and approved memory. Enable search or files when needed.",
  },
  {
    id: "blank",
    name: "Blank",
    role: "",
    avatar: "general",
    tools: [],
    instructions: "",
    starter: "Help me with this task: …",
    note: "No execution tools. Memory on; new bot-saved memories ask for approval.",
  },
] as const;
export function newBot(agents: Agent[], templateId = "blank"): Agent {
  const template =
    botTemplates.find((item) => item.id === templateId) || botTemplates[4];
  return {
    id: crypto.randomUUID(),
    name: "",
    description: template.role,
    avatar: template.avatar,
    model: "",
    instructions: template.instructions,
    tools: [...template.tools],
    permissions: "ask",
    memoryEnabled: true,
    favorite: false,
    greeting: "",
    starters: [template.starter],
    order:
      Math.max(
        -1,
        ...agents
          .filter((agent) => !agent.archived)
          .map((agent) => agent.order ?? 0),
      ) + 1,
    ...(template.id === "chief"
      ? {
          delegation: { enabled: true, agentIds: [], maxDepth: 2, maxSteps: 8 },
        }
      : {}),
  };
}
