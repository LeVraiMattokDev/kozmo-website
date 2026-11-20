import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Community and source access",
  "Kozmo was just rebuilt and its source repository is not public yet. Find the build guide, the container engine setup, the provider connections and the security notes.",
  "/community/",
);
export default function Community() {
  return (
    <SiteShell>
      <header className="page-heading wrap">
        <h1 id="content" tabIndex={-1}>
          A project
          <br />
          starting over.
        </h1>
        <p>
          Kozmo was rebuilt from the ground up, is MIT licensed and is early.
          Its source repository is not public yet, and no public community
          channel or contribution route has been announced.
        </p>
      </header>
      <div className="community-body wrap">
        <div className="community-statement">
          <h2>
            For now, <br />
            read the docs.
          </h2>
          <p>
            The documentation explains what the app does today, how to build it,
            and what is not tested yet. Public source access will come later.
          </p>
        </div>
        <nav className="resource-links" aria-label="Explore Kozmo">
          <Link href="/features/">
            <span>
              See what Kozmo does
              <small>
                Bots, their computers, shared folders, approvals and
                connections.
              </small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/build-from-source/">
            <span>
              Read the build guide
              <small>
                Requirements and commands for people with the source.
              </small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/container-engines/">
            <span>
              Install a container engine
              <small>Docker, Podman and the others, on each platform.</small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/connections/">
            <span>
              Connect your agents
              <small>
                What each provider’s subscription or API key unlocks.
              </small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/security/">
            <span>
              Read the security notes
              <small>
                What isolation protects against, and what it does not.
              </small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </div>
    </SiteShell>
  );
}
