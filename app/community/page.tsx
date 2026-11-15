import Link from "next/link";
import { Github, ArrowUpRight, BookOpen, Code2 } from "lucide-react";
import { SiteShell } from "../../components/SiteChrome";
export const metadata = { title: "Community" };
export default function Community() {
  return (
    <SiteShell>
      <div className="page-heading">
        <Github aria-hidden="true" size={38} strokeWidth={1.2} />
        <h1 id="content" tabIndex={-1}>
          Contribute to Kozmo.
        </h1>
        <p>
          Kozmo’s source is provided under the MIT license. A public GitHub
          repository and community channels have not been announced yet.
        </p>
      </div>
      <div className="community-content">
        <div className="info-band">
          <Code2 aria-hidden="true" size={23} />
          <div>
            <h2>Run the source locally.</h2>
            <p>
              The website and application have separate source repositories.
              Each includes its own dependencies and development commands.
              Access to the repositories is currently private.
            </p>
          </div>
        </div>
        <div className="community-links">
          <Link href="/docs/install/">
            <BookOpen aria-hidden="true" size={20} />
            <span>
              Build from source
              <small>Set up a local development environment.</small>
            </span>
            <ArrowUpRight aria-hidden="true" size={18} />
          </Link>
          <Link href="/docs/architecture/">
            <Code2 aria-hidden="true" size={20} />
            <span>
              Understand the architecture
              <small>Understand the app and website repositories.</small>
            </span>
            <ArrowUpRight aria-hidden="true" size={18} />
          </Link>
        </div>
        <p className="muted">
          We’ll link the official repository here when it’s available. No
          unofficial downloads or substitute repositories.
        </p>
      </div>
    </SiteShell>
  );
}
