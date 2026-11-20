import Link from "next/link";
import { Mascot } from "@kozmo/ui";
import { SiteShell } from "../components/SiteChrome";
import { BotTeam } from "../components/BotTeam";
import { ProductFigure } from "../components/ProductFigure";
import { pageMetadata } from "../lib/metadata";

export const metadata = pageMetadata(
  "Kozmo | A small team of AI bots, each with its own computer",
  "A desktop app for a small team of AI bots. Each bot has a face, a job, an agent and its own isolated computer. You talk to it, it works on its computer, and you watch and approve. Runs on the subscriptions you already have.",
  "/",
);

export default function Home() {
  return (
    <SiteShell>
      <section className="home-hero wrap">
        <div className="hero-copy">
          <h1 id="content" tabIndex={-1}>
            Bots, each with
            <br />a computer.
          </h1>
          <p className="hero-lead">
            Kozmo is a desktop app for a small team of AI bots. You talk to a
            bot, it works on its own computer, and you watch, steer and approve.
            Bots think with the subscriptions and API keys you already have.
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
            Early. No installer is published yet. Linux is the platform tested
            for real.
          </p>
        </div>
        <div className="hero-character" aria-hidden="true">
          <Mascot size={440} />
          <span>
            Kozmo
            <br />
            Desktop, early
          </span>
        </div>
      </section>
      <div className="edition-line wrap">
        <span>Kozmo Desktop / Early</span>
        <span>Your bots. Your subscriptions.</span>
        <span>MIT licensed</span>
      </div>
      <section className="home-product wrap" aria-label="The desktop app">
        <ProductFigure shot="conversation" priority />
      </section>

      <section className="team-section wrap" aria-labelledby="team-title">
        <div className="section-heading">
          <h2 id="team-title">Every bot has four things.</h2>
          <p>
            Make a bot for each kind of work: one that researches, one that
            keeps the build green, one that writes. Each keeps its own
            conversations and its own disk, so their work stays apart.
          </p>
        </div>
        <BotTeam />
        <div className="team-after">
          <p>
            The team sits on the left of the window, in your order. Each bot
            shows what it is doing: ready, working, waiting for you, or
            preparing its computer.
          </p>
          <Link className="text-link" href="/docs/bots/">
            Make a bot
          </Link>
        </div>
        <ProductFigure shot="newBot" />
      </section>

      <section className="feature-story wrap" aria-labelledby="computer-title">
        <div className="story-copy">
          <h2 id="computer-title">
            Its computer.
            <br />
            Not yours.
          </h2>
          <p>
            By default a bot’s computer is a container on your machine, run by
            Docker, Podman, OrbStack, Colima or Docker Desktop. It has its own
            disk that survives restarts. The bot can install software there and
            change any file in it.
          </p>
          <p>
            It reaches its own disk, the folders you share with it and the
            internet. It cannot see your other files, other bots’ computers or
            the container engine.
          </p>
          <Link className="text-link" href="/docs/computer/">
            A bot’s computer
          </Link>
        </div>
        <div className="story-detail">
          <p className="small-label">Open it beside the conversation</p>
          <dl className="capability-list">
            <div>
              <dt>Activity</dt>
              <dd>Every command it ran and every file it changed.</dd>
            </div>
            <div>
              <dt>Terminal</dt>
              <dd>A terminal on its computer, for you.</dd>
            </div>
            <div>
              <dt>Files</dt>
              <dd>Browse, preview, upload and download.</dd>
            </div>
            <div>
              <dt>Shared</dt>
              <dd>Folders of your machine, read only or not.</dd>
            </div>
          </dl>
        </div>
        <ProductFigure shot="computer" className="story-wide" />
      </section>

      <section className="approval-story wrap" aria-labelledby="ask-title">
        <div className="section-heading">
          <h2 id="ask-title">You decide how much it does alone.</h2>
          <div>
            <p>
              A bot can ask before it changes files and runs commands, ask only
              before commands, or work on its own. When it asks, answer in the
              conversation: allow once, always allow, or deny.
            </p>
            <p>
              A bot with its own computer works on its own by default, because
              the computer is the boundary. Some agents cannot ask at all: Pi
              never does, and neither does Codex in its own computer.
            </p>
            <Link className="text-link" href="/docs/autonomy/">
              How much a bot may do alone
            </Link>
          </div>
        </div>
        <ProductFigure shot="approval" />
        <p className="safety-note">
          A bot on this machine instead of its own computer has no isolation: it
          runs as you and can reach anything your account can. It asks first by
          default.
        </p>
      </section>

      <section className="feature-story wrap" aria-labelledby="connect-title">
        <div className="story-copy">
          <h2 id="connect-title">
            Runs on what
            <br />
            you already have.
          </h2>
          <p>
            Connect each provider once, with a subscription or an API key, and
            every bot that uses it gets access. Claude Code, Codex, OpenCode, Pi
            and Gemini CLI each sign in their own way; Kozmo shows what each way
            unlocks.
          </p>
          <p>
            OpenCode’s free models answer with no sign-in at all, so you can try
            a bot before you connect anything.
          </p>
          <Link className="text-link" href="/docs/connections/">
            Connect a provider
          </Link>
        </div>
        <ProductFigure shot="connections" />
      </section>

      <section className="home-bottom wrap">
        <div>
          <h2>Nothing goes through Kozmo.</h2>
          <p>
            There is no Kozmo account and no telemetry. Keys and tokens you
            paste stay in your system keychain. Each agent program talks to its
            provider directly, under that provider’s terms and limits.
          </p>
          <Link className="text-link" href="/privacy/">
            Where your data goes
          </Link>
        </div>
        <div>
          <h2>
            Early.
            <br />
            Here are the limits.
          </h2>
          <ul className="ruled-list">
            <li>
              No installer is published or signed yet, and the source is not
              public yet.
            </li>
            <li>
              Linux is the platform tested for real. Windows and macOS have not
              been tried on a real machine.
            </li>
            <li>
              Subscription sign-ins are tested up to the step that needs a real
              account. Only OpenCode’s free models have run a real conversation.
            </li>
            <li>No automatic updates.</li>
          </ul>
        </div>
      </section>
      <section className="end-callout wrap">
        <h2>Try it on your machine.</h2>
        <div>
          <p>
            With access to the source and Node.js, two commands start the app.
            Add a container engine to give bots their own computers, then make a
            bot and say hello.
          </p>
          <Link className="site-button primary" href="/download/">
            Build from source
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
