import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Community and source access",
  "Kozmo’s source repository is currently private. Find the build guide, provider setup and security notes. No public community channel has been announced.",
  "/community/",
);
export default function Community() {
  return (
    <SiteShell>
      <header className="page-heading wrap">
        <h1 id="content" tabIndex={-1}>
          A project
          <br />
          taking shape.
        </h1>
        <p>
          Kozmo is MIT licensed and in beta. Its source repository is currently
          private. No public community channel or contribution route has been
          announced.
        </p>
      </header>
      <div className="community-body wrap">
        <div className="community-statement">
          <h2>
            For now, <br />
            read the docs.
          </h2>
          <p>
            The documentation explains what the desktop app does today, what it
            needs to build and what is still missing. Public source access is
            not available yet.
          </p>
        </div>
        <nav className="resource-links" aria-label="Explore Kozmo">
          <Link href="/features/">
            <span>
              See what Kozmo does
              <small>
                Sessions, review, Komets, automations and the inbox.
              </small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/build-from-source/">
            <span>
              Read the build guide
              <small>
                Requirements and commands for people with source access.
              </small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/providers/">
            <span>
              Set up your agents
              <small>The agent CLIs Kozmo runs and how they sign in.</small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/security/">
            <span>
              Read the security notes
              <small>What runs where, and where your data is stored.</small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </div>
    </SiteShell>
  );
}
