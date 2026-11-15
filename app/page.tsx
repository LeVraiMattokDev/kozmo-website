import Link from "next/link";
import { Mascot } from "@kozmo/ui";
import { SiteShell } from "../components/SiteChrome";
import { BotTeam } from "../components/BotTeam";
import { ProductFigure } from "../components/ProductFigure";
import { pageMetadata } from "../lib/metadata";

export const metadata = pageMetadata(
  "Kozmo | Your own team of AI bots",
  "A desktop app for AI bots with memory, a real browser, a terminal and workspace files. Use your existing AI accounts. Try the scripted browser demo.",
  "/",
);

export default function Home() {
  return (
    <SiteShell>
      <section className="home-hero wrap">
        <div className="hero-copy">
          <h1 id="content" tabIndex={-1}>
            Your own team
            <br />
            of AI bots.
          </h1>
          <p className="hero-lead">
            A desktop app for bots with their own memory, a real browser, a
            terminal and files. Give Kozmo the brief. It brings the team
            together.
          </p>
          <div className="actions">
            <Link
              className="site-button primary"
              href="/demo/"
              prefetch={false}
            >
              Open the browser demo
            </Link>
            <Link className="site-button" href="/features/">
              See what bots can do
            </Link>
          </div>
          <p className="hero-note">
            Scripted demo. No account or API key needed.
          </p>
        </div>
        <div className="hero-character" aria-hidden="true">
          <Mascot size={440} />
          <span>
            Kozmo
            <br />
            Your chief of staff
          </span>
        </div>
      </section>
      <div className="edition-line wrap">
        <span>Kozmo Desktop / Beta</span>
        <span>Your accounts. Your computer or server.</span>
        <span>MIT licensed</span>
      </div>
      <section className="home-product wrap" aria-label="The real product">
        <ProductFigure shot="chat" priority />
      </section>

      <section className="team-section wrap" aria-labelledby="team-title">
        <div className="section-heading">
          <h2 id="team-title">Meet your first four bots.</h2>
          <p>
            Start with Kozmo, your chief of staff. It delegates to the others,
            follows their tasks and brings the results back to you. Talk to any
            specialist directly, too.
          </p>
        </div>
        <BotTeam />
        <div className="team-after">
          <p>
            Different briefs. Their own memory. Change their shape, colour,
            expression and accessory. Edit their instructions, model and tools,
            or create a bot of your own.
          </p>
          <Link className="text-link" href="/docs/bots/">
            Meet and customise your bots
          </Link>
        </div>
        <ProductFigure shot="delegation" />
      </section>

      <section className="feature-story wrap" aria-labelledby="browser-title">
        <div className="story-copy">
          <h2 id="browser-title">
            A real browser.
            <br />
            You can take the wheel.
          </h2>
          <p>
            Bots can open websites, click, type and read pages in their own
            Chromium sessions. Open the Browser panel to watch. Take control
            when you need to, then hand it back.
          </p>
          <p>
            Browsers run on the computer hosting Core. Their sign-ins last only
            for that session. Private network destinations and downloads are
            blocked.
          </p>
          <Link className="text-link" href="/docs/browser/">
            How the live browser works
          </Link>
        </div>
        <div className="story-detail">
          <p className="small-label">In the desktop app</p>
          <dl className="capability-list">
            <div>
              <dt>Watch</dt>
              <dd>See the live page from the conversation.</dd>
            </div>
            <div>
              <dt>Take control</dt>
              <dd>The bot waits while you navigate, click or type.</dd>
            </div>
            <div>
              <dt>Resume bot</dt>
              <dd>Let the bot continue where you left off.</dd>
            </div>
          </dl>
        </div>
        <ProductFigure shot="browser" className="story-wide" />
      </section>

      <section className="approval-story wrap" aria-labelledby="approval-title">
        <div className="section-heading">
          <h2 id="approval-title">The command is yours to approve.</h2>
          <div>
            <p>
              See the exact command and where it will run. Approve it once, or
              decline. Commands and file writes ask first by default. New
              memories always need your approval.
            </p>
            <Link className="text-link" href="/docs/agent-tools/">
              Read the approval rules
            </Link>
          </div>
        </div>
        <ProductFigure shot="approval" />
        <p className="safety-note">
          Approved commands run with Core’s operating-system permissions. They
          are not sandboxed.
        </p>
      </section>

      <section className="feature-story wrap" aria-labelledby="tools-title">
        <div className="story-copy">
          <h2 id="tools-title">
            Files and a terminal.
            <br />
            In the same workspace.
          </h2>
          <p>
            Give each bot the tools its job needs. Keep related conversations in
            projects. Let bots read and search the Core workspace, then review
            their proposed changes.
          </p>
          <p>
            Use a terminal on the Core computer, or connect it to a server over
            SSH with the keys you already use.
          </p>
          <Link className="text-link" href="/features/">
            Explore tools, memory and projects
          </Link>
        </div>
        <ProductFigure shot="capabilities" />
      </section>

      <section className="home-bottom wrap">
        <div>
          <h2>Bring the AI account you already use.</h2>
          <p>
            Connect an installed Codex, Claude Code or Gemini CLI through its
            existing sign-in. Or add a provider API key, Ollama or an
            OpenAI-compatible endpoint.
          </p>
          <p>
            Your provider’s eligibility, billing and usage limits still apply.
            Kozmo does not sell model access.
          </p>
          <Link className="text-link" href="/docs/subscriptions/">
            Connect your accounts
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
              Linux is the tested development platform. macOS and Windows still
              need live validation.
            </li>
            <li>
              Automations are saved drafts. They do not run on a schedule.
            </li>
            <li>
              No workspace file uploads or external service integrations. Avatar
              image uploads are supported.
            </li>
          </ul>
        </div>
      </section>
      <section className="end-callout wrap">
        <h2>See how the workspace feels.</h2>
        <div>
          <p>
            Explore the scripted demo in your browser. Real tools run in the
            desktop app with your own Core and model.
          </p>
          <Link className="site-button primary" href="/demo/" prefetch={false}>
            Open the browser demo
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
