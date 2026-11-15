import { SiteShell } from "../../components/SiteChrome";
import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Where your data goes",
  "How Kozmo stores demo and desktop data, handles Core credentials and connects to model providers, websites and your servers.",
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
          Storage and connections in the Kozmo beta. The website demo and a
          connected desktop workspace keep their data separately.
        </p>
      </header>
      <article className="essay wrap">
        <aside className="essay-aside">
          <span className="small-label">At a glance</span>
          <p>
            Demo records: this browser.
            <br />
            Desktop records: your Core.
            <br />
            Model requests: your provider.
          </p>
        </aside>
        <div className="prose">
          <h2>The browser demo</h2>
          <p>
            The demo saves conversations, bot definitions, project instructions,
            memory and preferences in this browser’s local storage when
            available. It uses scripted responses and does not call an AI
            provider or execute tools. Use sample content.
          </p>
          <p>
            Reset demo workspace in Settings → Storage restores sample records.
            Appearance preferences and onboarding completion remain saved. You
            can also clear this site’s browser storage. Neither action deletes
            data on a connected Core.
          </p>
          <h2>A connected workspace</h2>
          <p>
            Core stores workspace records in its data directory. Conversations
            and task output are plaintext. Provider keys are encrypted, with the
            encryption key in a separate file in the same directory. Access to
            both can recover the keys. Protect and back up the complete
            directory.
          </p>
          <p>
            The native app uses its platform application data directory. Its
            Core token passes through a private startup pipe and stays in
            memory. The standalone source launcher writes its token to a private{" "}
            <code>session-token</code> file. Its default data directory is{" "}
            <code>~/.local/share/kozmo</code>.
          </p>
          <p>
            Backend access tokens are held in memory for the current frontend
            session and cleared on disconnect. Provider keys are sent to Core,
            not saved with browser preferences.
          </p>
          <h2>Model providers and tools</h2>
          <p>
            Official CLIs manage their own sign-in. Conversation context sent to
            a model is handled under that CLI and provider’s terms. Direct API
            requests go from Core to the provider you configure.
          </p>
          <p>
            Web searches and page requests contact external websites. Live
            browser sessions run on the Core machine in separate temporary
            profiles. Closing the Browser panel leaves the session running. Stop
            browser ends it and clears its sign-ins. Sessions are not restored
            after Core restarts.
          </p>
          <p>
            Avatar images are cropped and resized on your device, then stored
            with the bot. They are separate from workspace file uploads, which
            are not implemented.
          </p>
          <h2>Website hosting</h2>
          <p>
            This website includes no analytics SDK or advertising tracker. It is
            served through Nginx and Cloudflare. Hosting and proxy services may
            process operational data such as IP addresses and request logs. No
            hosting retention period is specified here.
          </p>
          <h2>A Core you host</h2>
          <p>
            A remote Core manages its own storage and retention. Check its
            configuration before sending sensitive information. Kozmo’s beta is
            intended for a single trusted workspace owner.
          </p>
        </div>
      </article>
    </SiteShell>
  );
}
