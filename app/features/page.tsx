import Link from "next/link";
import {
  Brain,
  Files,
  Globe,
  SquareTerminal,
  ShieldCheck,
  Workflow,
  CalendarClock,
  SlidersHorizontal,
  ArrowUpRight,
  Check,
  MessageSquare,
} from "lucide-react";
import { SiteShell } from "../../components/SiteChrome";
export const metadata = { title: "Features" };
const features = [
  {
    id: "tasks",
    icon: Workflow,
    title: "Follow delegated work.",
    text: "Start an explicit task and follow its parent and child runs. Agents can delegate within configured limits, use workspace file tools, and request approval for writes.",
    items: [
      "Task progress and results",
      "Parent and child cancellation",
      "Write approvals and manual retries",
    ],
    status:
      "Requires a connected Core and model; demo activity is illustrative",
  },
  {
    id: "subscriptions",
    icon: MessageSquare,
    title: "Use your existing accounts.",
    text: "Connect the official Codex, Claude Code, and Gemini CLIs through the local service. Each CLI keeps control of its own sign-in.",
    items: [
      "Existing CLI accounts",
      "Separate installation and sign-in checks",
      "Your provider’s plan and limits",
    ],
    status: "Local text conversations; source setup required",
  },
  {
    id: "agents",
    icon: SlidersHorizontal,
    title: "Create and edit agents.",
    text: "Choose an agent’s name, model, and instructions. Tool and permission settings are available for backends that support them.",
    items: [
      "Agent creation and editing",
      "Model and instruction settings",
      "Visible permission controls",
    ],
    status: "Demo and connected workspace",
  },
  {
    id: "chat",
    icon: MessageSquare,
    title: "Chat with the agent you choose.",
    text: "Switch agents and models from the message box. Responses support Markdown and code blocks, and you can stop or retry a reply.",
    items: [
      "Markdown and highlighted code",
      "Streaming, cancel, copy, edit, and retry",
      "Agent selection and attachment UI",
    ],
    status: "Demo preview and live local CLI conversations",
  },
  {
    id: "memory",
    icon: Brain,
    title: "Save and edit notes.",
    text: "Keep preferences or project notes in Memory. Agents can search their own entries and propose new memories during a task. You review each proposal before it is saved.",
    items: [
      "Searchable memory entries",
      "Create, edit, and delete",
      "Saved notes and agent-scoped context",
    ],
    status: "Agent-scoped memory; proposed saves always require approval",
  },
  {
    id: "projects",
    icon: Files,
    title: "Group chats by project.",
    text: "Create a project, write its instructions, and assign agents to it. Related conversations appear in that project.",
    items: [
      "Project workspaces",
      "Instructions and agent context",
      "Conversation organization",
    ],
    status: "Demo and connected workspace",
  },
  {
    id: "web",
    icon: Globe,
    title: "Browse the web.",
    text: "Agents search the web, open pages, read their text and links, and cite the URLs they used. Addresses on your private network ask for approval first.",
    items: [
      "Web search with top results",
      "Page text and links",
      "Redirects re-checked at every hop",
    ],
    status: "Requires a connected Core; no JavaScript, cookies, or sign-in",
  },
  {
    id: "terminal",
    icon: SquareTerminal,
    title: "Work on your computer or server.",
    text: "Give an agent a terminal on this computer or on a server over SSH. Each command shows in the conversation and waits for your approval by default.",
    items: [
      "Local commands in the Core workspace",
      "SSH with your existing keys",
      "Two-minute limit per command",
    ],
    status: "Requires a connected Core; SSH uses BatchMode, never passwords",
  },
  {
    id: "tools",
    icon: ShieldCheck,
    title: "Decide what needs approval.",
    text: "Reading and browsing are free. Commands, file writes, private addresses, and new memories ask first. Change the policy per tool or per agent.",
    items: [
      "Per-agent capabilities",
      "Per-tool Ask, Allow, or Deny",
      "One-time, expiring approvals",
    ],
    status: "Enforced by Core",
  },
  {
    id: "automations",
    icon: CalendarClock,
    title: "Draft scheduled tasks.",
    text: "Save a prompt and schedule for a recurring task, such as a weekly briefing. This version saves the draft without running it.",
    items: [
      "Create and edit schedule drafts",
      "Pause and resume configuration",
      "Space for run history",
    ],
    status: "Schedule drafts only; execution is not enabled",
  },
];
export default function Features() {
  return (
    <SiteShell>
      <div className="page-heading">
        <h1 id="content" tabIndex={-1}>
          What Kozmo can do.
        </h1>
        <p>
          Agents with memory, a web browser, and a terminal, on your computer or
          your own server. Each feature lists what works today.
        </p>
      </div>
      <div className="feature-detail-list">
        {features.map((f) => (
          <section className="feature-detail" id={f.id} key={f.id}>
            <div className="feature-detail-symbol">
              <f.icon size={34} strokeWidth={1.2} />
            </div>
            <div>
              <h2>{f.title}</h2>
              <p>{f.text}</p>
              <small className="feature-status">{f.status}</small>
            </div>
            <ul>
              {f.items.map((i) => (
                <li key={i}>
                  <Check aria-hidden="true" size={14} />
                  {i}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="page-callout">
        <h2>Try it in your browser.</h2>
        <Link className="site-button primary" href="/demo/" prefetch={false}>
          Open the demo <ArrowUpRight aria-hidden="true" size={16} />
        </Link>
      </div>
    </SiteShell>
  );
}
