import Link from "next/link";
import { Mascot } from "@kozmo/ui";
import { SiteShell } from "../../components/SiteChrome";
import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "About the project",
  "Why Kozmo brings your AI accounts, specialist bots and tools into one desktop workspace, and where the MIT-licensed beta stands today.",
  "/about/",
);
export default function About() {
  return (
    <SiteShell>
      <header className="page-heading about-heading wrap">
        <div>
          <h1 id="content" tabIndex={-1}>
            A place for
            <br />
            your AI team.
          </h1>
          <p>
            Kozmo brings the accounts you use and the work you do into one
            desktop workspace. Give each bot a job. Keep the context with it.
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
            Beta software.
            <br />
            MIT licensed.
            <br />
            Built around your own Core.
          </p>
        </div>
        <div className="prose">
          <h2>Why build Kozmo?</h2>
          <p>
            Using several AI accounts can mean switching interfaces and finding
            the right conversation again. Kozmo keeps those conversations in one
            place, grouped by project, with bots that have their own
            instructions and memory.
          </p>
          <p>
            Kozmo, the chief of staff, can split work between specialists and
            combine their results. The bots have tools to act: a live browser, a
            terminal and workspace files. Their permissions determine what they
            can do, and what needs your approval.
          </p>
          <h2>Your workspace, on your terms.</h2>
          <p>
            The desktop connects to Kozmo Core. Run Core on your own computer or
            host it on a server. Connect the official Codex, Claude Code or
            Gemini CLI, or configure a model API. Kozmo does not sell model
            access or provide a hosted Core service.
          </p>
          <h2>Where it stands.</h2>
          <p>
            The app is in beta under the MIT license. The source repositories
            are currently private and no installer is published. Linux is the
            tested development platform. macOS and Windows need live validation.
          </p>
          <p>
            The browser demo is a separate sample workspace. Its responses and
            tool activity are scripted. It is a way to explore the interface
            without a model account.
          </p>
          <p>
            Kozmo is an independent project, unaffiliated with model providers.
          </p>
          <Link className="text-link" href="/docs/architecture/">
            Read how Kozmo is built
          </Link>
        </div>
      </article>
    </SiteShell>
  );
}
