import Link from "next/link";
import { Mascot } from "@kozmo/ui";
import { SiteShell } from "../../components/SiteChrome";
import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "About the project",
  "Why Kozmo gives each AI bot its own computer, what it promises, and where the MIT-licensed, rebuilt desktop app stands today.",
  "/about/",
);
export default function About() {
  return (
    <SiteShell>
      <header className="page-heading about-heading wrap">
        <div>
          <h1 id="content" tabIndex={-1}>
            Bots with
            <br />
            their own computers.
          </h1>
          <p>
            Kozmo gives a few AI bots of your own a face, a job and a computer
            to work on, and puts you beside them to watch, steer and approve.
          </p>
        </div>
        <div className="about-mascot" aria-hidden="true">
          <Mascot size={320} />
        </div>
      </header>
      <article className="essay wrap">
        <div className="essay-aside">
          <span className="small-label">The project</span>
          <p>
            Early software.
            <br />
            MIT licensed.
            <br />
            Your bots, your subscriptions.
          </p>
        </div>
        <div className="prose">
          <h2>Why build Kozmo?</h2>
          <p>
            AI agents are good at real work: they read, write, run commands and
            install what they need. Run them on your own machine and they can
            reach everything your account can. Kozmo gives each bot a computer
            of its own instead, so you can let it work and still know what it
            can touch.
          </p>
          <h2>Three rules for every release.</h2>
          <p>
            <strong>Fluid.</strong> The interface must not stutter, even in a
            long conversation; tests measure it against time budgets.{" "}
            <strong>Clean.</strong> Few features, each finished, and no dead
            ends. <strong>Predictable.</strong> A bot with its own computer only
            touches that computer and the folders you share with it.
          </p>
          <h2>Your agents, on your terms.</h2>
          <p>
            Kozmo drives the agent programs themselves: Claude Code, Codex,
            OpenCode, Pi, Gemini CLI, and any agent that speaks the Agent Client
            Protocol. They use the subscriptions and API keys you already have.
            Kozmo never passes model traffic through a server of its own, has no
            account, and sends no telemetry.
          </p>
          <h2>Where it stands.</h2>
          <p>
            Kozmo was rebuilt from the ground up and is early. Installers build
            for Linux, Windows and macOS, but none is published or signed yet,
            and the source is not public yet. Linux is the platform tested for
            real; Windows and macOS have not been tried on a real machine.
          </p>
          <p>
            Kozmo is an independent project, unaffiliated with the providers
            whose agents it runs. Their names are trademarks of their owners.
          </p>
          <Link className="text-link" href="/docs/">
            Read the documentation
          </Link>
        </div>
      </article>
    </SiteShell>
  );
}
