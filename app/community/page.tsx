import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Community and source access",
  "Kozmo’s repositories are currently private. Find the working demo, build documentation and architecture notes. No public community channel has been announced.",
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
          Kozmo is MIT licensed and in beta. Its source repositories are
          currently private. No public community channel or contribution route
          has been announced.
        </p>
      </header>
      <div className="community-body wrap">
        <div className="community-statement">
          <h2>
            For now, <br />
            come take a look.
          </h2>
          <p>
            The demo is available without an account. The docs explain what the
            product does today and what building it requires. Public source
            access is not available yet.
          </p>
        </div>
        <nav className="resource-links" aria-label="Explore Kozmo">
          <Link href="/demo/" prefetch={false}>
            <span>
              Try the browser demo
              <small>Explore a sample workspace with scripted responses.</small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/install/">
            <span>
              Read the build guide
              <small>
                Requirements and commands for people with source access.
              </small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/architecture/">
            <span>
              Understand the architecture
              <small>
                How the desktop, Core, providers and tools fit together.
              </small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/docs/security/">
            <span>
              Read the security notes
              <small>Permissions, storage and the limits of approvals.</small>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </div>
    </SiteShell>
  );
}
