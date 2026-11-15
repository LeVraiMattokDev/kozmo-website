import Link from "next/link";
import { ProductScreenshot } from "../components/ProductScreenshot";
import { ArrowRight } from "lucide-react";
import { Mascot } from "@kozmo/ui";
import { SiteShell } from "../components/SiteChrome";

const agents = [
  {
    name: "Kozmo",
    kind: "general",
    role: "Everyday questions and planning",
    tools: "Web, files, memory",
  },
  {
    name: "Atlas",
    kind: "code",
    role: "Code and servers",
    tools: "Terminal, files, web, memory",
  },
  {
    name: "Ada",
    kind: "research",
    role: "Research with sources",
    tools: "Web, files, memory",
  },
  {
    name: "Muse",
    kind: "writing",
    role: "Writing and editing",
    tools: "Files, web, memory",
  },
];

const capabilities = [
  [
    "Memory",
    "Each agent keeps its own notes. A new memory needs your approval, and you can edit or delete any of them.",
  ],
  [
    "Web",
    "Search, open a page, follow its links. Pages are read as text, and the agent cites the URLs it used.",
  ],
  [
    "Terminal",
    "One command at a time, on this computer or on a server over SSH with the keys you already use.",
  ],
  [
    "Files",
    "Read, list and search the Core workspace folder. Writing files is a separate switch.",
  ],
  [
    "Delegation",
    "An agent can split a task between up to three others and wait for their answers.",
  ],
];

const limits = [
  "There is no installer yet. You build the app from source with Node.js and Rust.",
  "The web tool reads pages as text. It can’t click, fill in forms or run JavaScript.",
  "Commands are not sandboxed. Once approved, a command can do anything your user account can.",
  "Automations are saved as drafts. Nothing runs on a schedule.",
  "macOS and Windows builds have not been tested on real machines.",
];

export default function Home() {
  return (
    <SiteShell>
      <section className="home-hero">
        <h1 id="content" tabIndex={-1}>
          Agents that work on your computer, and ask before they touch it.
        </h1>
        <div className="home-hero-side">
          <p>
            Kozmo is a desktop app for AI agents with their own memory, a web
            browser and a terminal. They use the Codex, Claude Code or Gemini
            account you already pay for, on your machine or on your own server.
          </p>
          <div className="home-actions">
            <Link
              className="site-button primary"
              href="/demo/"
              prefetch={false}
            >
              Try the demo in your browser
            </Link>
            <Link className="text-link" href="/download/">
              Install from source <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>
          <p className="home-note">Open source under MIT. Beta.</p>
        </div>
      </section>

      <section className="home-shot" aria-label="Screenshot">
        <figure>
          <ProductScreenshot
            title="Chat and tool activity"
            src="/shots/agent-chat.webp"
            width={2880}
            height={1800}
            alt="Kozmo with bots in the sidebar. Atlas ran node --version after approval, searched the web, read the Node.js release page and answered that 26.x is the current LTS line, citing its source."
          />
          <figcaption>
            A real run with a Codex account. Atlas asked to run{" "}
            <code>node --version</code>, waited for approval, searched the web
            and read the release page.
          </figcaption>
        </figure>
      </section>

      <section className="home-split">
        <div className="home-split-text">
          <h2>Every command waits for you.</h2>
          <p>
            When an agent wants to run something, you see the exact command and
            where it will run. Approve it once, or decline.
          </p>
          <p>
            Reading files and opening public pages don’t need a click. Running
            commands, writing files, saving memories and opening addresses on
            your local network always do, unless you change that rule.
          </p>
          <Link className="text-link" href="/docs/agent-tools/">
            How approvals work <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
        <ProductScreenshot
          title="Command approval"
          className="home-split-image"
          src="/shots/approval.webp"
          width={1656}
          height={570}
          alt="Atlas wants to run a command: this computer $ node --version, with Decline and Approve once buttons."
          loading="lazy"
        />
      </section>

      <section className="home-split home-split-reverse">
        <ProductScreenshot
          title="Agent capabilities"
          className="home-split-image"
          src="/shots/capabilities.webp"
          width={1192}
          height={868}
          alt="Agent settings with Memory, Web browsing, Terminal and Workspace files switched on, and commands set to run on this computer."
          loading="lazy"
        />
        <div className="home-split-text">
          <h2>Give each agent only what it needs.</h2>
          <dl className="home-defs">
            {capabilities.map(([term, text]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="home-agents" aria-labelledby="agents-heading">
        <div className="home-section-head">
          <h2 id="agents-heading">Four agents to start with.</h2>
          <p>
            Rename them, rewrite their instructions, change their tools, or make
            your own.
          </p>
        </div>
        <ul>
          {agents.map((agent) => (
            <li key={agent.name}>
              <Mascot kind={agent.kind} size={44} />
              <h3>{agent.name}</h3>
              <p>{agent.role}</p>
              <small>{agent.tools}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="home-columns">
        <div>
          <h2>Bring your own model.</h2>
          <p>
            Kozmo calls the official Codex, Claude Code and Gemini CLIs on your
            computer. They keep their own sign-in, and your plan’s limits still
            apply. You can also add an API key for OpenAI, Anthropic or Google,
            or point it at Ollama or any OpenAI-compatible server.
          </p>
          <p>
            Kozmo doesn’t sell model access and doesn’t have an account system.
          </p>
          <Link className="text-link" href="/docs/providers/">
            Supported providers <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
        <div>
          <h2>What it doesn’t do yet.</h2>
          <ul className="home-limits">
            {limits.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="home-install" aria-labelledby="install-heading">
        <h2 id="install-heading">Run it from source.</h2>
        <p>
          You need Node.js 26 or later, Rust, and the Tauri prerequisites for
          your system. From the source folder:
        </p>
        <pre>
          <code>npm install{"\n"}npm run desktop</code>
        </pre>
        <p>
          The app starts its own Core in the background. To keep everything on a
          server instead, run Core there and connect over HTTPS.
        </p>
        <div className="home-actions">
          <Link className="site-button" href="/docs/install/">
            Read the install guide
          </Link>
          <Link className="text-link" href="/docs/connection/">
            Run Core on a server <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
