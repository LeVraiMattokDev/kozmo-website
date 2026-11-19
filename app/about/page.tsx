import Link from "next/link";
import { Mascot } from "@kozmo/ui";
import { SiteShell } from "../../components/SiteChrome";
import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "About the project",
  "Why Kozmo puts your coding agents, projects and Git work in one desktop app, where it comes from, and where the MIT-licensed beta stands today.",
  "/about/",
);
export default function About() {
  return (
    <SiteShell>
      <header className="page-heading about-heading wrap">
        <div>
          <h1 id="content" tabIndex={-1}>
            One place for
            <br />
            your agents.
          </h1>
          <p>
            Kozmo puts the coding agents you already use, the projects they work
            on and the changes they make into one desktop window.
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
            Your agents, your sign-ins.
          </p>
        </div>
        <div className="prose">
          <h2>Why build Kozmo?</h2>
          <p>
            Agent CLIs are good at the work and hard to follow in a terminal.
            Running several at once means several windows, several checkouts and
            no single view of what changed. Kozmo gives each session a tab, each
            parallel task a worktree, and every change a diff you can read
            before you commit.
          </p>
          <p>
            Komets go one step further. They are agents of your own that look
            after several projects, remember what they learned and run the
            habits you set up with them. They are still experimental.
          </p>
          <h2>Your agents, on your terms.</h2>
          <p>
            Kozmo starts the CLIs you install and uses their own sign-ins. Your
            provider’s plan, billing and limits stay as they are. Kozmo Cloud,
            for paid models through a Kozmo account, is optional.
          </p>
          <h2>Where it comes from.</h2>
          <p>
            Kozmo is based on MonoCode v0.16.0, an MIT-licensed desktop app. The
            upstream license, copyright and provider notices are kept with the
            source.
          </p>
          <h2>Where it stands.</h2>
          <p>
            The app is in beta under the MIT license. The source repository is
            currently private and no installer is published. Linux is the tested
            platform. macOS and Windows still need validation on real machines,
            and automatic updates stay off until signed releases exist.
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
