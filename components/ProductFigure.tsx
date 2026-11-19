import { existsSync } from "node:fs";
import { join } from "node:path";
import { ProductScreenshot } from "./ProductScreenshot";

// Fixed capture sizes keep replacement images from changing the page geometry.
const shots = {
  workspace: {
    file: "workspace.webp",
    width: 2880,
    height: 1800,
    title: "A coding session in Kozmo",
    alt: "Kozmo with a project sidebar, five session tabs and a Claude Code conversation that explored the project, ran commands and edited a test file.",
    caption:
      "Sessions open as tabs. Each one drives an agent CLI in your project.",
  },
  changes: {
    file: "changes.webp",
    width: 2880,
    height: 1800,
    title: "Changes beside the conversation",
    alt: "A session with the Changes panel open on the right, listing one modified file with a commit message field and a Commit button.",
    caption: "Review what the agent changed, then commit from the same window.",
  },
  providers: {
    file: "providers.webp",
    width: 2880,
    height: 1800,
    title: "Provider accounts in Settings",
    alt: "Settings, Providers page, listing Claude Code, Codex and Devin with their default accounts and an Add account button.",
    caption: "Kozmo uses the sign-ins of the agent CLIs you install.",
  },
  conflicts: {
    file: "conflicts.webp",
    width: 2880,
    height: 1800,
    title: "Resolving a merge conflict",
    alt: "A merge of feature/coupons into main stopped on a conflict. The Changes panel shows Continue, Abort and Resolve with Agent, and a dialog for pricing.ts offers Accept Current, Accept Incoming and both orders for each conflict.",
    caption:
      "Pick a side for each conflict, then continue the merge from Changes.",
  },
  blame: {
    file: "blame.webp",
    width: 2880,
    height: 1800,
    title: "Blame in the editor",
    alt: "An editor tab for pricing.ts with blame on: each block of lines shows its author and age, and a card shows the commit Free shipping from 50.00 with Open commit, File history and Copy hash.",
    caption: "Blame shows who last changed each line, and when.",
  },
  references: {
    file: "references.webp",
    width: 2880,
    height: 1800,
    title: "Find References in the editor",
    alt: "An editor tab for pricing.ts with a list of six references to lineTotal, grouped by file across pricing.ts, checkout.ts and receipt.ts, answered by typescript-language-server.",
    caption:
      "Find References lists every use, grouped by file. The footer names the language server.",
  },
  usage: {
    file: "usage.webp",
    width: 2880,
    height: 1800,
    title: "Usage history in Settings",
    alt: "Settings, Usage page, with token totals for today, the last 7 and the last 30 days, a chart of tokens per day and a table by provider, where Codex and Cursor costs show as Not reported and Kozmo Cloud shows credits.",
    caption:
      "Tokens per turn, and a cost only where the provider reported one.",
  },
  setup: {
    file: "setup.webp",
    width: 1112,
    height: 1346,
    title: "The first-launch setup",
    alt: "Set up Kozmo dialog, step 1 of 3, Agents on this computer. Claude Code and Codex are found, each with its sign-in command; eight other agents are folded away and Kozmo Cloud offers Sign in with browser.",
    caption: "The first launch checks which agent CLIs are installed.",
  },
  automations: {
    file: "automations.webp",
    width: 1798,
    height: 1240,
    title: "Automation templates",
    alt: "New automation screen with templates such as Find critical bugs on weekdays at 09:00 and Scan codebase for vulnerabilities on Mondays.",
    caption: "Start an automation from a template or from scratch.",
  },
  kometAvatar: {
    file: "komet-avatar.webp",
    width: 1132,
    height: 1000,
    title: "The Komet avatar editor",
    alt: "Avatar editor with a preview, body, face, colour and accessory choices, an Export PNG button and Save avatar.",
    caption: "Pick a Komet’s body, face, colour and accessory.",
  },
} as const;

export function ProductFigure({
  shot,
  className = "",
  priority = false,
}: {
  shot: keyof typeof shots;
  className?: string;
  priority?: boolean;
}) {
  const { file, caption, ...props } = shots[shot];
  // New views appear after captures are added and the static site is rebuilt.
  // Until then, do not pass an absent asset to the browser or invent a UI.
  if (!existsSync(join(process.cwd(), "public", "shots", file))) return null;
  return (
    <figure className={`product-figure ${className}`}>
      <ProductScreenshot
        {...props}
        src={`/shots/${file}`}
        loading={priority ? "eager" : "lazy"}
      />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
