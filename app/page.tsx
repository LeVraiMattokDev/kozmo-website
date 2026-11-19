import Link from "next/link";
import { Mascot } from "@kozmo/ui";
import { SiteShell } from "../components/SiteChrome";
import { KometTeam } from "../components/KometTeam";
import { ProductFigure } from "../components/ProductFigure";
import { pageMetadata } from "../lib/metadata";

export const metadata = pageMetadata(
  "Kozmo | A GUI for your coding agents",
  "A desktop app that opens your projects and drives Claude Code, Codex, Cursor and other agent CLIs with your own sign-ins. Sessions in tabs, Git worktrees, review, automations and Komets.",
  "/",
);

export default function Home() {
  return (
    <SiteShell>
      <section className="home-hero wrap">
        <div className="hero-copy">
          <h1 id="content" tabIndex={-1}>
            A GUI for your
            <br />
            coding agents.
          </h1>
          <p className="hero-lead">
            Kozmo opens your projects and drives the agent CLIs you already use:
            Claude Code, Codex, Cursor and more. Run sessions side by side,
            review what changed and commit from one window.
          </p>
          <div className="actions">
            <Link className="site-button primary" href="/download/">
              Build from source
            </Link>
            <Link className="site-button" href="/features/">
              See what it does
            </Link>
          </div>
          <p className="hero-note">
            Beta. No installer yet. Linux is the tested platform.
          </p>
        </div>
        <div className="hero-character" aria-hidden="true">
          <Mascot size={440} />
          <span>
            Kozmo
            <br />
            Desktop beta
          </span>
        </div>
      </section>
      <div className="edition-line wrap">
        <span>Kozmo Desktop / Beta</span>
        <span>Your projects. Your agent sign-ins.</span>
        <span>MIT licensed</span>
      </div>
      <section className="home-product wrap" aria-label="The desktop app">
        <ProductFigure shot="workspace" priority />
      </section>

      <section className="feature-story wrap" aria-labelledby="agents-title">
        <div className="story-copy">
          <h2 id="agents-title">
            Ten agents.
            <br />
            One window.
          </h2>
          <p>
            Kozmo runs installed CLIs for Claude Code, Codex, Cursor, Grok
            Build, OpenCode, Antigravity, Pi, omp, fx and Devin. The model
            picker lists what your connected providers offer in the current
            project.
          </p>
          <p>
            Each provider keeps its own sign-in, plan and usage limits. Kozmo
            starts the CLI; it does not resell its access. On first launch, a
            short setup finds the CLIs you have installed and opens your first
            session.
          </p>
          <Link className="text-link" href="/docs/providers/">
            Set up a provider
          </Link>
        </div>
        <div className="story-detail">
          <p className="small-label">In every session</p>
          <dl className="capability-list">
            <div>
              <dt>Tabs and panes</dt>
              <dd>Each tab is a session. Split panes right or down.</dd>
            </div>
            <div>
              <dt>Permission mode</dt>
              <dd>From supervised to full access, as the agent allows.</dd>
            </div>
            <div>
              <dt>Worktrees</dt>
              <dd>Give a parallel task its own Git checkout.</dd>
            </div>
          </dl>
        </div>
        <ProductFigure shot="providers" className="story-wide" />
      </section>

      <section className="approval-story wrap" aria-labelledby="review-title">
        <div className="section-heading">
          <h2 id="review-title">Read the diff before you commit.</h2>
          <div>
            <p>
              The Changes panel shows what the agent touched. Open a diff,
              comment on a line and send it back to the chat, stage files and
              commit. The history graph, branches and pull requests are in the
              same place.
            </p>
            <p>
              When a merge or rebase stops on conflicts, pick a side for each
              one there, or ask the agent to resolve them. In the editor, go to
              a definition, find references, and see who changed each line.
            </p>
            <Link className="text-link" href="/docs/source-control/">
              Worktrees and source control
            </Link>
          </div>
        </div>
        <ProductFigure shot="changes" />
        <p className="safety-note">
          Agents run as your user account. Kozmo adds no sandbox of its own, so
          choose the permission mode before you send.
        </p>
      </section>

      <section className="team-section wrap" aria-labelledby="team-title">
        <div className="section-heading">
          <h2 id="team-title">Komets work across your projects.</h2>
          <p>
            Komets are experimental agents of your own. Each one has its own
            conversation, instructions, memory and habits. Give it projects to
            look after and it can start sessions there for you.
          </p>
        </div>
        <KometTeam />
        <div className="team-after">
          <p>
            Combine a body, face, colour and accessory in the avatar editor.
            Export the look as a PNG, or save it to your Kozmo account to use it
            on another desktop.
          </p>
          <Link className="text-link" href="/docs/komets/">
            Meet Komets
          </Link>
        </div>
        <ProductFigure shot="kometAvatar" className="compact-shot" />
      </section>

      <section className="feature-story wrap" aria-labelledby="auto-title">
        <div className="story-copy">
          <h2 id="auto-title">
            Work that starts
            <br />
            on its own.
          </h2>
          <p>
            Automations run a prompt on a schedule, or when a new issue or pull
            request appears in your inbox. Each run opens a session in the
            project you chose, in its checkout or a fresh worktree.
          </p>
          <p>
            The inbox brings in GitHub, GitLab, Jira, Linear and Azure DevOps
            work items, and the checks on your pull requests.
          </p>
          <Link className="text-link" href="/docs/automations/">
            Set up an automation
          </Link>
        </div>
        <ProductFigure shot="automations" />
      </section>

      <section className="home-bottom wrap">
        <div>
          <h2>Bring the agents you already pay for.</h2>
          <p>
            Sign in to each CLI the way its maker documents. Kozmo uses that
            sign-in, so your plan, billing and limits stay with the provider.
          </p>
          <p>
            Optional: connect a Kozmo account to use paid models through Kozmo
            Cloud. You see the estimated credits before each message is sent.
          </p>
          <Link className="text-link" href="/docs/kozmo-cloud/">
            How Kozmo Cloud credits work
          </Link>
        </div>
        <div>
          <h2>
            Still a beta.
            <br />
            Here are the limits.
          </h2>
          <ul className="ruled-list">
            <li>
              No published installer. Building needs source access, which is
              currently private.
            </li>
            <li>
              Linux is the tested platform. macOS and Windows have not been
              validated on real machines yet.
            </li>
            <li>
              Automatic updates stay off until signed releases are published.
            </li>
            <li>Komets and remote sessions over SSH are experimental.</li>
          </ul>
        </div>
      </section>
      <section className="end-callout wrap">
        <h2>Run it on your machine.</h2>
        <div>
          <p>
            With source access, two commands start the desktop app. Then open a
            project folder, choose an agent and send a message.
          </p>
          <Link className="site-button primary" href="/download/">
            Build from source
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
