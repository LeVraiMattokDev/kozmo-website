import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { ProductFigure } from "../../components/ProductFigure";
import { pageMetadata } from "../../lib/metadata";

export const metadata = pageMetadata(
  "What Kozmo does",
  "Bots with a face, a job, an agent and their own computer. Conversations with every step shown, a terminal and files on each bot’s computer, shared folders, approvals, and connections to the subscriptions you already have.",
  "/features/",
);

export default function Features() {
  return (
    <SiteShell>
      <header className="page-heading wrap">
        <h1 id="content" tabIndex={-1}>
          A team you can
          <br />
          watch at work.
        </h1>
        <p>
          Make a few bots, give each one a job, and talk to them. Each bot works
          on its own computer, and Kozmo shows you everything it does there: the
          steps in the conversation, the commands and files on its computer, and
          the questions it asks you.
        </p>
      </header>
      <div className="feature-index wrap">
        <a href="#bots">Bots</a>
        <a href="#conversations">Conversations</a>
        <a href="#computers">Computers</a>
        <a href="#shared">Shared folders</a>
        <a href="#asking">Asking first</a>
        <a href="#connections">Connections</a>
        <a href="#missing">Limits</a>
      </div>
      <section className="feature-story wrap" id="bots">
        <div className="story-copy">
          <h2>A bot is a face, a job and a computer.</h2>
          <p>
            Give a bot a name, a role and instructions: what it is for and how
            it should work. Kozmo gives those to its agent at the start of every
            conversation. Compose its face from a shape, a face, a colour and an
            extra.
          </p>
          <p>
            Each bot keeps a memory file, <code>MEMORY.md</code>, on its
            computer. Its instructions tell it to read and update it, and you
            can edit it yourself from the bot’s settings.
          </p>
          <Link className="text-link" href="/docs/bots/">
            Make and manage bots
          </Link>
        </div>
        <div className="story-detail">
          <h3>Agents it can run on.</h3>
          <dl className="capability-list">
            <div>
              <dt>Built in</dt>
              <dd>Claude Code, Codex, OpenCode, Pi and Gemini CLI.</dd>
            </div>
            <div>
              <dt>Custom agent</dt>
              <dd>
                Any program that speaks the Agent Client Protocol. You give the
                command that starts it.
              </dd>
            </div>
            <div>
              <dt>Model</dt>
              <dd>From the models the agent offers, or its default.</dd>
            </div>
          </dl>
          <p>
            Drag bots into your order. Archive one to hide it and stop its
            computer, or delete it with its conversations.
          </p>
        </div>
        <ProductFigure shot="newBot" className="story-wide" />
      </section>
      <section className="approval-story wrap" id="conversations">
        <div className="section-heading">
          <h2>
            Every step,
            <br />
            in the conversation.
          </h2>
          <div>
            <p>
              A bot’s reply shows its thoughts, its plan, and each tool it used:
              the searches, the files it read and changed with their diffs, and
              the commands it ran with their output. Steps that failed are
              marked.
            </p>
            <p>
              Each bot keeps several conversations. Type while it works and your
              message waits in a queue. When a bot cannot answer, the message
              box says why and what to do, and keeps what you wrote.
            </p>
          </div>
        </div>
        <ProductFigure shot="conversation" />
      </section>
      <section className="feature-story wrap" id="computers">
        <div className="story-copy">
          <h2>
            Its own computer,
            <br />
            open beside it.
          </h2>
          <p>
            A bot’s own computer is an isolated container on your machine, with
            a disk that survives restarts. Open it with the screen icon or{" "}
            <code>Ctrl J</code> (<code>Cmd J</code> on macOS) to see its CPU,
            memory and disk, and four views.
          </p>
          <p>
            Stop or start it, reset it to rebuild the computer and keep its home
            folder, or erase it to start again empty. Idle computers stop by
            themselves after the time you set.
          </p>
          <Link className="text-link" href="/docs/computer/">
            A bot’s computer
          </Link>
        </div>
        <div className="story-detail">
          <h3>Four views.</h3>
          <dl className="capability-list">
            <div>
              <dt>Activity</dt>
              <dd>Every command it ran and every file it changed.</dd>
            </div>
            <div>
              <dt>Terminal</dt>
              <dd>A full terminal on its computer.</dd>
            </div>
            <div>
              <dt>Files</dt>
              <dd>
                Browse, preview, upload, download, rename and delete files.
              </dd>
            </div>
            <div>
              <dt>Shared</dt>
              <dd>The folders of your machine it may reach.</dd>
            </div>
          </dl>
        </div>
        <ProductFigure shot="computer" className="story-wide" />
      </section>
      <section className="feature-story wrap" id="shared">
        <div className="story-copy">
          <h2>Share a folder, not your machine.</h2>
          <p>
            A bot with its own computer reaches your files only through folders
            you share with it. Each appears inside its computer as{" "}
            <code>/shared/name</code>. Make it read only, or let the bot change
            files; you can switch either way later.
          </p>
          <p>
            Files the bot creates in a shared folder belong to you. Kozmo’s own
            data and the container engine’s socket are never visible to a bot,
            even inside a folder you share.
          </p>
          <Link className="text-link" href="/docs/computer/#shared">
            Share a folder
          </Link>
        </div>
        <ProductFigure shot="sharedFolders" />
      </section>
      <section className="feature-story wrap" id="asking">
        <div className="story-copy">
          <h2>It asks when you want it to.</h2>
          <p>
            Choose how much each bot may do alone: ask before changing files and
            running commands, change files freely and ask before commands, or
            never ask. When it asks, answer with Allow once, Always allow or
            Deny, or with the keys <code>Y</code>, <code>A</code> and{" "}
            <code>N</code>.
          </p>
          <p>
            The bot editor only offers what the chosen agent supports, and says
            why when a level is missing.
          </p>
          <Link className="text-link" href="/docs/autonomy/">
            How much a bot may do alone
          </Link>
        </div>
        <ProductFigure shot="approval" />
      </section>
      <section className="feature-story wrap" id="connections">
        <div className="story-copy">
          <h2>
            Your subscriptions.
            <br />
            Your keys.
          </h2>
          <p>
            Connect each provider once. A subscription sign-in runs the
            provider’s own sign-in program in a short-lived container and shows
            its link and code; an API key is pasted once. Every bot that uses
            that provider gets access.
          </p>
          <p>
            A connection reads “Signed in, not verified yet” until a bot has
            answered with it, because no provider can check a sign-in without
            using it. Disconnect removes the credential everywhere, including
            every bot’s computer.
          </p>
          <Link className="text-link" href="/docs/connections/">
            Connect a provider
          </Link>
        </div>
        <div className="story-detail">
          <h3>Without any sign-in.</h3>
          <p>
            OpenCode’s free models answer with no account. This capture is from
            a real run of the app: an OpenCode bot in its own container, asking
            before each step.
          </p>
          <ProductFigure shot="opencodeReal" />
        </div>
        <ProductFigure shot="connections" className="story-wide" />
      </section>
      <section className="feature-notes wrap" id="more">
        <div id="keyboard">
          <h2>From the keyboard.</h2>
          <p>
            Everything in Kozmo works from the keyboard. <code>Ctrl K</code>{" "}
            searches and runs anything, and <code>Ctrl /</code> lists every
            shortcut (<code>Cmd</code> on macOS).
          </p>
        </div>
        <div id="this-machine">
          <h2>Or on this machine.</h2>
          <p>
            Without a container engine, a bot can work in a folder on your
            machine instead. It then runs as you, with no isolation, using the
            agent program installed on your machine.
          </p>
        </div>
        <div id="themes">
          <h2>Dark and light.</h2>
          <p>
            Kozmo follows your system’s theme, or stays dark or light if you
            prefer.
          </p>
        </div>
        <div id="private">
          <h2>No account.</h2>
          <p>
            Kozmo has no account and sends no telemetry. Your bots,
            conversations and settings stay in one folder on your machine.
          </p>
        </div>
      </section>
      <section className="feature-story wrap" id="missing">
        <div className="story-copy">
          <h2>
            What is not
            <br />
            there yet.
          </h2>
          <p>
            Kozmo was rebuilt from the ground up and is early. These are not in
            the first version: scheduled tasks, bots handing work to each other,
            a live browser view, computers on a remote server, a phone app and
            automatic updates.
          </p>
          <Link className="text-link" href="/docs/security/">
            Security and limits
          </Link>
        </div>
        <div className="story-detail">
          <h3>And what is not tested.</h3>
          <ul className="ruled-list">
            <li>No installer is published or signed yet.</li>
            <li>
              Linux is the platform tested for real. Windows and macOS, and the
              container engines there, have not been tried on a real machine.
            </li>
            <li>
              Each subscription sign-in is tested up to the step that needs a
              real account.
            </li>
          </ul>
        </div>
      </section>
      <section className="end-callout wrap">
        <h2>Build it and try it.</h2>
        <div>
          <p>
            You need access to the source, Node.js, and a container engine for
            bots with their own computers.
          </p>
          <Link className="site-button primary" href="/download/">
            Build from source
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
