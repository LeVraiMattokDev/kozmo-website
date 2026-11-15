import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { ProductFigure } from "../../components/ProductFigure";
import { pageMetadata } from "../../lib/metadata";

export const metadata = pageMetadata(
  "What bots can do",
  "Meet Kozmo’s chief of staff and specialist bots. Explore delegation, live browsing, memory, terminal commands, character editing and approval controls.",
  "/features/",
);

export default function Features() {
  return (
    <SiteShell>
      <header className="page-heading wrap">
        <h1 id="content" tabIndex={-1}>
          Give your bots
          <br />
          real work.
        </h1>
        <p>
          A browser to look things up. A terminal to get things done. Memory to
          keep the context. You choose the tools, and review the actions that
          need approval.
        </p>
      </header>
      <div className="feature-index wrap">
        <a href="#tasks">Delegation</a>
        <a href="#web">Browser</a>
        <a href="#agents">Characters</a>
        <a href="#tools">Approvals</a>
        <a href="#memory">Memory & files</a>
        <a href="#subscriptions">AI accounts</a>
      </div>
      <section className="feature-story wrap" id="tasks">
        <div className="story-copy">
          <h2>Kozmo keeps the team together.</h2>
          <p>
            Start a conversation with Kozmo. Your chief of staff can delegate a
            bounded task to Atlas, Ada or Muse, run independent tasks in
            parallel and combine their answers.
          </p>
          <p>
            Follow delegated work in the conversation and Tasks. Cancelling a
            parent task also cancels its children. A specialist’s tools are
            limited by both its own permissions and the parent’s.
          </p>
          <Link className="text-link" href="/docs/bots/">
            How the bots work together
          </Link>
        </div>
        <div className="story-detail">
          <h3>One brief, several specialists.</h3>
          <dl className="capability-list">
            <div>
              <dt>Atlas</dt>
              <dd>Code, files and server work.</dd>
            </div>
            <div>
              <dt>Ada</dt>
              <dd>Research and source comparisons.</dd>
            </div>
            <div>
              <dt>Muse</dt>
              <dd>Writing and editing.</dd>
            </div>
          </dl>
          <p>You can also talk to a specialist directly.</p>
        </div>
        <ProductFigure shot="delegation" className="story-wide" />
      </section>
      <section className="feature-story wrap" id="web">
        <div className="story-copy">
          <h2>Browse the actual website.</h2>
          <p>
            Each bot can have its own Chromium session. It can navigate, click,
            type, scroll and read pages that run JavaScript. Open the Browser
            panel to see the live page.
          </p>
          <p>
            Take control to interact yourself. The bot waits until you select
            Resume bot. Stop browser ends the session and clears its sign-ins.
          </p>
          <Link className="text-link" href="/docs/browser/">
            Set up the live browser
          </Link>
        </div>
        <div className="story-detail">
          <h3>Know the boundaries.</h3>
          <ul className="ruled-list">
            <li>Install Chromium on the machine running Core.</li>
            <li>Up to four separate bot browsers at a time.</li>
            <li>No restored sessions after Core restarts.</li>
            <li>Private network destinations and downloads are blocked.</li>
            <li>
              The separate page-reading tool can request private addresses with
              approval.
            </li>
          </ul>
        </div>
        <ProductFigure shot="browser" className="story-wide" />
      </section>
      <section className="feature-story wrap" id="agents">
        <div className="story-copy">
          <h2>
            Give each bot
            <br />
            its own character.
          </h2>
          <p>
            Choose a shape, colour, expression and accessory. Or upload a PNG,
            JPEG or WebP as its avatar. The app crops and resizes it on your
            device. Image generation is not included.
          </p>
          <p>
            Set its name, instructions and model separately. Appearance gives a
            bot a familiar face; instructions tell it how to work.
          </p>
          <Link className="text-link" href="/docs/bots/">
            Edit a bot
          </Link>
        </div>
        <div className="story-detail">
          <h3>Choose what it can use.</h3>
          <p>
            Memory, web browsing, terminal access and workspace files are
            separate capabilities. Choose where terminal commands run: the Core
            computer or a server over SSH.
          </p>
          <ProductFigure shot="capabilities" />
        </div>
        <ProductFigure shot="character" className="story-wide character-shot" />
      </section>
      <section className="approval-story wrap" id="tools">
        <div className="section-heading">
          <h2>
            Review the action
            <br />
            before it runs.
          </h2>
          <div>
            <p>
              By default, terminal commands, file writes and live-browser tool
              actions ask first. New memories always require approval. Each
              request is shown in the conversation and can be approved once or
              declined.
            </p>
            <p>
              Global tool policies can ask, allow or deny. A bot’s permission
              setting can add further restrictions.
            </p>
            <Link className="text-link" href="/docs/agent-tools/">
              Understand tools and approvals
            </Link>
          </div>
        </div>
        <ProductFigure shot="approval" />
        <p className="safety-note">
          Approvals expire after five minutes. Approved shell commands are not
          sandboxed.
        </p>
      </section>
      <section className="feature-notes wrap" id="memory">
        <div>
          <h2>Context that stays with the bot.</h2>
          <p>
            Each bot searches its own memory and proposes notes for you to
            approve. Inspect, edit and delete those entries in Memory.
          </p>
        </div>
        <div id="projects">
          <h2>A place for the work.</h2>
          <p>
            Group conversations in projects with their own instructions and
            assigned bots. Bots can list, read and search the configured Core
            workspace. File writes are a separate capability.
          </p>
        </div>
        <div id="terminal">
          <h2>
            A terminal here.
            <br />
            Or on your server.
          </h2>
          <p>
            Run one non-interactive command at a time, with a two-minute limit.
            SSH uses your existing keys or SSH agent. It does not ask for a
            password.
          </p>
        </div>
        <div id="chat">
          <h2>Talk, then put it to work.</h2>
          <p>
            Choose a bot and model in the composer. Keep Tools on for tool use
            in the conversation, or turn it off for plain chat. You can also
            start an explicit task from Tasks.
          </p>
        </div>
      </section>
      <section className="feature-story wrap" id="subscriptions">
        <div className="story-copy">
          <h2>
            Your accounts.
            <br />
            Your choice of model.
          </h2>
          <p>
            Use an installed Codex, Claude Code or Gemini CLI through its
            existing sign-in. Or configure OpenAI, Anthropic, Google, Ollama or
            an OpenAI-compatible API.
          </p>
          <p>
            Provider plans and limits still apply. Local Ollama and the official
            CLIs are separate installations.
          </p>
          <Link className="text-link" href="/docs/providers/">
            Configure model access
          </Link>
        </div>
        <div className="story-detail" id="automations">
          <h3>What is still missing?</h3>
          <ul className="ruled-list">
            <li>Automations are schedule drafts. Execution is not enabled.</li>
            <li>
              Workspace file uploads and external integrations are not
              implemented.
            </li>
            <li>No installer is published. Source access is private.</li>
            <li>macOS and Windows still need live validation.</li>
          </ul>
        </div>
      </section>
      <section className="end-callout wrap">
        <h2>Try the workspace.</h2>
        <div>
          <p>
            The web demo uses sample data and scripted responses. Real tools
            need a connected Core and model.
          </p>
          <Link className="site-button primary" href="/demo/" prefetch={false}>
            Open the browser demo
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
