import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Where your data goes",
  "Kozmo has no account and no telemetry. What the desktop app keeps on your machine, what the agent programs send to their providers, and what this website collects.",
  "/privacy/",
);
export default function Privacy() {
  return (
    <SiteShell>
      <header className="page-heading wrap">
        <h1 id="content" tabIndex={-1}>
          Where your
          <br />
          data goes.
        </h1>
        <p>
          Kozmo has no account, no server of its own and no telemetry. What it
          keeps stays on your machine. What your bots say to a model goes to
          that model’s provider.
        </p>
      </header>
      <article className="essay wrap">
        <aside className="essay-aside">
          <span className="small-label">At a glance</span>
          <p>
            Bots and conversations: your machine.
            <br />
            Keys and tokens: your keychain.
            <br />
            Prompts: your provider.
            <br />
            Kozmo: nothing.
          </p>
        </aside>
        <div className="prose">
          <h2>What stays on your machine</h2>
          <p>
            Your bots, conversations, settings and logs are kept in one folder
            of the app’s data: <code>~/.config/Kozmo</code> on Linux,{" "}
            <code>%APPDATA%\Kozmo</code> on Windows and{" "}
            <code>~/Library/Application Support/Kozmo</code> on macOS. Each
            bot’s computer, with its files and memory, lives in your container
            engine, or in a folder on your machine for a bot without isolation.
          </p>
          <p>
            API keys and tokens you paste are encrypted with your system’s
            keychain and given only to that provider’s agent. On Linux without a
            keychain, Kozmo refuses to store them rather than keep them in plain
            text. Some subscription sign-ins are kept as the provider’s own
            credential file, in a volume of your container engine that only that
            provider’s bots can reach.
          </p>
          <h2>What the agents send</h2>
          <p>
            Each bot runs an agent program, such as Claude Code or Codex, that
            sends your messages and what it reads on its computer to its
            provider, under that provider’s terms. The agents may also fetch
            pages and call services on the internet when a bot works. Kozmo does
            not see, relay or store any of that traffic, apart from the
            conversation it shows you.
          </p>
          <p>
            Apart from what the agents and bots do, Kozmo’s only downloads are
            the computers’ base system and about 1.5 GB of tools, fetched by
            your container engine the first time and again when the tools
            change. Kozmo does not update itself and sends no usage data.
          </p>
          <h2>This website</h2>
          <p>
            This website sets no cookies of its own and includes no analytics or
            advertising tracker. It is served through Nginx and Cloudflare,
            which may process operational data such as IP addresses and request
            logs. No hosting retention period is specified here.
          </p>
          <Link className="text-link" href="/docs/security/">
            Security and limits
          </Link>
        </div>
      </article>
    </SiteShell>
  );
}
