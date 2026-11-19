import { SiteShell } from "../../components/SiteChrome";
import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Where your data goes",
  "How the Kozmo desktop app stores your sessions and credentials, what agent CLIs and Kozmo Cloud send to providers, and what this website collects.",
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
          Storage and connections in the Kozmo beta. Most of what Kozmo keeps
          stays on your computer. Model requests go to the provider you chose.
        </p>
      </header>
      <article className="essay wrap">
        <aside className="essay-aside">
          <span className="small-label">At a glance</span>
          <p>
            Sessions and notes: your computer.
            <br />
            Agent requests: your provider.
            <br />
            Cloud requests: OpenRouter.
          </p>
        </aside>
        <div className="prose">
          <h2>The desktop app</h2>
          <p>
            Sessions, notes, settings and automations are stored in the app’s
            data directory on your computer. The desktop app does not send usage
            analytics.
          </p>
          <p>
            Your Kozmo account credentials and the keys that pair your phone are
            kept in the operating system’s keyring. Inbox tokens for GitLab,
            Jira, Linear and Azure DevOps are stored in the app’s local data;
            Disconnect deletes them. GitHub uses the sign-in of the GitHub CLI.
          </p>
          <h2>Agent CLIs and their providers</h2>
          <p>
            Kozmo starts the agent CLIs you install. Each CLI manages its own
            sign-in and sends your prompts and project context to its provider
            under that provider’s terms. Kozmo does not see or store the
            provider’s copy.
          </p>
          <p>
            Agents read and change files in the projects you open, and run
            commands as your user account. Kozmo adds no sandbox of its own.
          </p>
          <h2>Kozmo Cloud</h2>
          <p>
            Kozmo Cloud is optional. When you send a message with a Cloud model,
            the draft and the conversation messages included in the request go
            to Kozmo Cloud, which forwards them to OpenRouter. Kozmo Cloud keeps
            the reply for seven days so an interrupted send can be recovered.
          </p>
          <p>
            Your account stores your email, your wallet and its transactions,
            and an optional Komet look. Usage analytics are recorded only if you
            opt in. You can export your account data or delete the account.
          </p>
          <h2>Other machines and your phone</h2>
          <p>
            Remote sessions run on a machine you add over SSH. That machine
            keeps its own session database and your source files stay there.
          </p>
          <p>
            The phone app connects directly to your desktop over an encrypted,
            mutually authenticated connection. It does not go through a Kozmo
            server.
          </p>
          <h2>This website</h2>
          <p>
            This website includes no analytics SDK or advertising tracker. It is
            served through Nginx and Cloudflare. Hosting and proxy services may
            process operational data such as IP addresses and request logs. No
            hosting retention period is specified here.
          </p>
        </div>
      </article>
    </SiteShell>
  );
}
