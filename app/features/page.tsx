import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { ProductFigure } from "../../components/ProductFigure";
import { pageMetadata } from "../../lib/metadata";

export const metadata = pageMetadata(
  "What Kozmo does",
  "Sessions in tabs and split panes, Git worktrees, a file editor, diff review, source control, a terminal, notes, automations, an inbox for work items, Komets and Kozmo Cloud.",
  "/features/",
);

export default function Features() {
  return (
    <SiteShell>
      <header className="page-heading wrap">
        <h1 id="content" tabIndex={-1}>
          Your agents,
          <br />
          in one workspace.
        </h1>
        <p>
          Open a project, pick an agent and a model, and send a message. Kozmo
          keeps the sessions, the files, the diffs and the Git history next to
          each other, so you can follow the work and decide what to keep.
        </p>
      </header>
      <div className="feature-index wrap">
        <a href="#sessions">Sessions</a>
        <a href="#review">Review & Git</a>
        <a href="#komets">Komets</a>
        <a href="#automations">Automations</a>
        <a href="#inbox">Inbox</a>
        <a href="#accounts">Accounts</a>
      </div>
      <section className="feature-story wrap" id="sessions">
        <div className="story-copy">
          <h2>Every tab is a session.</h2>
          <p>
            Open a project folder, choose an agent and send a message. Keep
            conversations grouped by project, in folders if you like. Split
            panes right or down to watch two sessions side by side.
          </p>
          <p>
            Choose the model, reasoning effort and permission mode in the
            composer. Mention files with <code>@</code>, run skills and slash
            commands with <code>/</code>, and attach files or images.
          </p>
          <Link className="text-link" href="/docs/sessions/">
            Projects and sessions
          </Link>
        </div>
        <div className="story-detail">
          <h3>Supported agent CLIs.</h3>
          <dl className="capability-list">
            <div>
              <dt>Agent CLIs</dt>
              <dd>
                Claude Code, Codex, Cursor, Grok Build, OpenCode, Antigravity,
                Pi, omp, fx and Devin.
              </dd>
            </div>
            <div>
              <dt>Antigravity</dt>
              <dd>Available on macOS and Linux only.</dd>
            </div>
            <div>
              <dt>Kozmo Cloud</dt>
              <dd>Optional paid models through a Kozmo account.</dd>
            </div>
          </dl>
          <p>
            One is enough. On first launch, a short setup finds the ones you
            have and shows install help for the others.
          </p>
        </div>
        <ProductFigure shot="workspace" className="story-wide" />
      </section>
      <section className="approval-story wrap" id="review">
        <div className="section-heading">
          <h2>
            Review the change
            <br />
            before it ships.
          </h2>
          <div>
            <p>
              Each task can run in its own Git worktree, so parallel agents do
              not edit the same checkout. The Changes panel lists modified
              files. Open a diff, comment on a line to send it back to the chat,
              then stage and commit.
            </p>
            <p>
              Switch or create branches, read the history graph, push, and
              create, merge or close pull requests through the GitHub CLI.
            </p>
            <Link className="text-link" href="/docs/source-control/">
              Worktrees and source control
            </Link>
          </div>
        </div>
        <ProductFigure shot="changes" />
        <p className="safety-note">
          Agents run as your user account. Kozmo adds no sandbox of its own.
        </p>
      </section>
      <section className="feature-notes wrap" id="tools">
        <div id="editor">
          <h2>An editor when you need one.</h2>
          <p>
            Browse the project in Explorer, open files in editor tabs and save
            them. Go to File and Find in Files work across the project.
          </p>
        </div>
        <div id="terminal">
          <h2>
            A terminal.
            <br />
            In the same window.
          </h2>
          <p>
            Open a terminal tab or the terminal dock for the project. It runs on
            your machine with your shell.
          </p>
        </div>
        <div id="notes">
          <h2>Notes and search.</h2>
          <p>
            Keep notes beside your sessions and mention them in a message.
            Search finds files, conversations, messages and projects.
          </p>
        </div>
        <div id="operator">
          <h2>Let an agent drive Kozmo.</h2>
          <p>
            Start a message with <code>/operator</code> and the agent can open
            sessions, split panes, manage worktrees and read your notes, in that
            thread only.
          </p>
        </div>
      </section>
      <section className="feature-story wrap" id="komets">
        <div className="story-copy">
          <h2>
            Komets look after
            <br />
            your projects.
          </h2>
          <p>
            A Komet is an experimental agent of your own. It has its own
            conversation, instructions and memory. Assign it projects and it can
            see their sessions, notes and folders, start new sessions there and
            hear back when they finish.
          </p>
          <p>
            Habits are scheduled tasks you set up with a Komet. Choose what it
            should do on each run and when the result is worth telling you
            about.
          </p>
          <Link className="text-link" href="/docs/komets/">
            Meet Komets
          </Link>
        </div>
        <div className="story-detail">
          <h3>Give it a face.</h3>
          <p>
            Three bodies, four faces, four colours and four accessories. Export
            the preview as a PNG. Image uploads are not supported.
          </p>
          <ProductFigure shot="kometAvatar" />
        </div>
      </section>
      <section className="feature-story wrap" id="automations">
        <div className="story-copy">
          <h2>Automations that run.</h2>
          <p>
            Schedule a prompt hourly, daily, on weekdays or weekly. Or trigger
            it when a new issue or pull request appears in your inbox. Each run
            opens a session with the agent, model and permission mode you chose.
          </p>
          <p>
            Runs start while Kozmo is open. A run missed while the app was
            closed can catch up within the grace window you set.
          </p>
          <Link className="text-link" href="/docs/automations/">
            Set up an automation
          </Link>
        </div>
        <ProductFigure shot="automations" />
      </section>
      <section className="feature-notes wrap" id="inbox">
        <div>
          <h2>Your work items, in an inbox.</h2>
          <p>
            Connect GitHub, GitLab, Jira, Linear or Azure DevOps. Read issues
            and pull requests, comment, ask an agent about one or start work on
            it in a project.
          </p>
        </div>
        <div id="checks">
          <h2>Pull request checks.</h2>
          <p>
            See the checks on your GitHub pull requests. When one fails, start a
            session to repair it with the failure as context.
          </p>
        </div>
        <div id="remote">
          <h2>
            Sessions on
            <br />
            another machine.
          </h2>
          <p>
            Experimental: add a machine over SSH. Kozmo installs a small host
            there and its sessions keep running when you close the desktop.
          </p>
        </div>
        <div id="mobile">
          <h2>Follow along on your phone.</h2>
          <p>
            A companion app pairs with the desktop. Read sessions, send
            messages, start sessions and stop turns. It is built from source for
            now.
          </p>
        </div>
      </section>
      <section className="feature-story wrap" id="accounts">
        <div className="story-copy">
          <h2>
            Your accounts.
            <br />
            Your choice of model.
          </h2>
          <p>
            Kozmo uses each CLI’s own sign-in or API key. Add several Claude
            Code or Codex accounts and switch between them. Provider plans and
            limits still apply.
          </p>
          <p>
            Kozmo Cloud is optional. Connect a Kozmo account to use paid models
            in the same conversation, with the estimated credits shown before
            you send.
          </p>
          <Link className="text-link" href="/docs/providers/">
            Set up providers
          </Link>
        </div>
        <div className="story-detail" id="missing">
          <h3>What is still missing?</h3>
          <ul className="ruled-list">
            <li>No installer is published. Source access is private.</li>
            <li>macOS and Windows have not been validated on real machines.</li>
            <li>Automatic updates wait for signed releases.</li>
            <li>
              Komets and remote sessions are experimental. Remote projects have
              no terminal, <code>@</code> mentions or <code>/operator</code>.
            </li>
            <li>The phone app needs your own Expo build.</li>
          </ul>
        </div>
      </section>
      <section className="end-callout wrap">
        <h2>Build it and try it.</h2>
        <div>
          <p>
            Node.js, Rust and your platform’s Tauri prerequisites are all you
            need, along with source access.
          </p>
          <Link className="site-button primary" href="/download/">
            Build from source
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
