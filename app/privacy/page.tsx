import { SiteShell } from "../../components/SiteChrome";
export const metadata = { title: "Privacy" };
export default function Privacy() {
  return (
    <SiteShell>
      <div className="page-heading compact">
        <h1 id="content" tabIndex={-1}>
          Where your data goes.
        </h1>
        <p>Storage and connections in the Kozmo beta.</p>
      </div>
      <article className="prose">
        <h2>Demo workspace</h2>
        <p>
          The demo saves workspace information in your browser’s local storage.
          That can include conversations, agent definitions, project
          instructions, memory entries, and preferences. The demo does not call
          an AI provider or execute tools. Use sample content while evaluating
          it.
        </p>
        <h2>Backend connections</h2>
        <p>
          When you test a backend, the app sends a request to the address you
          enter. Authentication tokens are held in memory for the current
          session. Provider keys are not saved in browser storage. Core saves
          workspace records in its configured data directory. Provider keys are
          encrypted there, with the encryption key stored separately in the same
          directory. Protect access to that directory. Official agent CLIs
          manage their own sign-in and send conversation content to their
          provider under that provider’s terms.
        </p>
        <p>
          The native app stores its workspace in the platform’s application data
          directory. Its Core access token passes through a private pipe and
          stays in memory. The standalone source launcher instead writes its
          token to a private <code>session-token</code> file in the data
          directory, which defaults to <code>~/.local/share/kozmo</code>.
        </p>
        <h2>Clearing local data</h2>
        <p>
          Use the workspace’s storage settings to reset demo data, or remove
          this site’s browser storage. This deletes local demo changes on that
          browser; it does not delete any data on an external backend.
        </p>
        <h2>Hosting</h2>
        <p>
          This application does not include an analytics SDK or advertising
          tracker. The hosting service may process standard operational
          information such as request logs under its own terms.
        </p>
        <h2>Project status</h2>
        <p>
          Kozmo is beta software. A remote backend controls its own storage and
          retention; check its configuration before sending sensitive data.
        </p>
      </article>
    </SiteShell>
  );
}
