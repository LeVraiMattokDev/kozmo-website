import { existsSync } from "node:fs";
import { join } from "node:path";
import { ProductScreenshot } from "./ProductScreenshot";

// Fixed capture sizes keep replacement images from changing the page geometry. The
// interface captures are 1440 × 900 at twice the pixel density; the real run is 1280 × 820.
type Shot = {
  file: string;
  width: number;
  height: number;
  /** Pixels per CSS pixel in the capture; 2 unless given. */
  density?: number;
  title: string;
  alt: string;
  caption: string;
};

const shots = {
  conversation: {
    file: "conversation.webp",
    width: 2880,
    height: 1800,
    title: "A conversation with a bot",
    alt: "Kozmo with a team of five bots on the left: Ada, Linus waiting for you, Grace not connected, Mira with a computer problem and Otto preparing its computer. Ada, a researcher, answers a question about competitors' prices: a thought, then a group of steps (a web search, three pages fetched, one of which failed, and a Python script run), then a table of prices.",
    caption:
      "Each bot keeps its own conversations. Every step it takes is listed, and failures are marked.",
  },
  computer: {
    file: "computer.webp",
    width: 2880,
    height: 1800,
    title: "A bot's computer, with its terminal",
    alt: "The same conversation with Ada's computer open on the right: an isolated computer, running, with its CPU, memory, disk and number of programs. The Terminal tab shows root@ada running uname, ls of its home folder and cat reports/pricing.csv.",
    caption:
      "Open a bot's computer beside the conversation. The terminal runs on that computer, not on yours.",
  },
  files: {
    file: "files.webp",
    width: 2880,
    height: 1800,
    title: "Files on a bot's computer",
    alt: "Ada's computer panel on the Files tab: the home folder /root with the folders notes, projects, reports and scripts, the file pricing.csv inside reports, MEMORY.md, and a Shared folders entry.",
    caption:
      "Browse a bot's files, preview them, upload from your machine or download what it made.",
  },
  sharedFolders: {
    file: "shared-folders.webp",
    width: 2880,
    height: 1800,
    title: "Shared folders",
    alt: "Ada's computer panel on the Shared tab: Ada can only reach folders of this machine that you share here, each under /shared. One folder, /home/you/Documents/Reports, appears as /shared/reports and is read only, with a switch to change that and a Share another folder button.",
    caption:
      "A bot reaches your files only through folders you share, read only or not.",
  },
  approval: {
    file: "approval.webp",
    width: 2880,
    height: 1800,
    title: "A bot asks before it runs a command",
    alt: "Linus, an engineer bot, waiting for you: Linus wants to run a command, rm -rf node_modules/.cache, with the buttons Allow once (Y), Always allow (A) and Deny (N). The message box says Waiting for you and offers to add a message for when Linus is done.",
    caption:
      "When a bot asks first, you answer in the conversation, with a button or a key.",
  },
  newBot: {
    file: "new-bot.webp",
    width: 2880,
    height: 1800,
    title: "Creating a bot",
    alt: "The New bot dialog: an avatar built from a shape, face, colour and extra, with a Surprise me button; name Sam, role Support and instructions; the computer, where Its own computer is recommended and This machine works with no isolation; the agent, Claude Code, and its model; and how much it may do alone, set to Works on its own.",
    caption:
      "A bot has a face, a job, an agent to think with and a computer to work on.",
  },
  connections: {
    file: "connections.webp",
    width: 2880,
    height: 1800,
    title: "Connections",
    alt: "The Connections page: Claude Code connected with a Claude subscription and used by three bots; Codex signed in with an OpenAI API key, not verified yet; OpenCode, which works without signing in, with a sign-in for ChatGPT, GitHub Copilot or OpenCode Zen, an API key, or the sign-in already on this machine.",
    caption:
      "Connect each provider once, with a subscription or an API key. Every bot that uses it gets access.",
  },
  opencodeReal: {
    file: "opencode-real.webp",
    width: 1280,
    height: 820,
    density: 1,
    title: "A real OpenCode bot in an isolated computer",
    alt: "A capture of Kozmo in its light theme with one bot, Otto, running OpenCode's free model in an isolated computer. Asked to write and run a Python program, it reads /root/MEMORY.md, asks before each command and file, gets Allow once three times, and answers that /root/hello.py printed 55.",
    caption:
      "From a real run: OpenCode's free model, no sign-in, asking before each step in its own container.",
  },
} satisfies Record<string, Shot>;

export function ProductFigure({
  shot,
  className = "",
  priority = false,
}: {
  shot: keyof typeof shots;
  className?: string;
  priority?: boolean;
}) {
  const { file, caption, density = 2, ...props }: Shot = shots[shot];
  // New views appear after captures are added and the static site is rebuilt.
  // Until then, do not pass an absent asset to the browser or invent a UI.
  if (!existsSync(join(process.cwd(), "public", "shots", file))) return null;
  return (
    <figure className={`product-figure ${className}`}>
      <ProductScreenshot
        {...props}
        density={density}
        src={`/shots/${file}`}
        loading={priority ? "eager" : "lazy"}
      />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
