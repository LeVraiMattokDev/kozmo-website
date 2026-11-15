import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { CodeBlock } from "../../components/CodeBlock";
import { pageMetadata } from "../../lib/metadata";

export const metadata = pageMetadata(
  "Run Kozmo",
  "Kozmo is in beta with no published installer. Try the scripted browser demo, or read the source-build requirements for Linux, macOS and Windows.",
  "/download/",
);
const platforms = [
  {
    name: "Linux",
    status: "Tested development platform",
    text: "Build with Node.js 26+, Rust and the Tauri prerequisites for your distribution.",
    href: "/docs/install/#native",
    action: "Read the Linux build steps",
  },
  {
    name: "macOS",
    status: "Live validation still needed",
    text: "The source uses Tauri. Builds on real Macs still need validation before a release.",
    href: "/docs/install/#platforms",
    action: "Read the platform status",
  },
  {
    name: "Windows",
    status: "Live validation still needed",
    text: "The source uses Tauri. Builds on real Windows machines still need validation before a release.",
    href: "/docs/install/#platforms",
    action: "Read the platform status",
  },
];
export default function Download() {
  return (
    <SiteShell>
      <header className="page-heading wrap">
        <h1 id="content" tabIndex={-1}>
          First, try it
          <br />
          in your browser.
        </h1>
        <div>
          <p>
            Kozmo is in beta. There is no published installer, and access to the
            MIT-licensed source is currently private. The scripted demo is open
            to everyone.
          </p>
          <Link className="site-button primary" href="/demo/" prefetch={false}>
            Open the browser demo
          </Link>
        </div>
      </header>
      <div className="download-grid wrap">
        {platforms.map((p) => (
          <section className="download-platform" key={p.name}>
            <span className="small-label">{p.status}</span>
            <h2>{p.name}</h2>
            <p>{p.text}</p>
            <p className="platform-status">No published installer</p>
            <Link className="site-button primary" href={p.href}>
              {p.action}
            </Link>
          </section>
        ))}
      </div>
      <section className="feature-story wrap" id="source">
        <div className="story-copy">
          <h2>
            Already have
            <br />
            the source?
          </h2>
          <p>
            Install Node.js 26 or newer, npm, Rust and your platform’s Tauri
            prerequisites. Run these commands from the application repository.
          </p>
          <p>
            The native window starts its own Core and connects automatically.
            Install and sign in to your preferred CLI separately, or configure
            an API provider.
          </p>
          <Link className="text-link" href="/docs/install/">
            Read the full build guide
          </Link>
        </div>
        <div className="source-command">
          <span className="small-label">In the application source folder</span>
          <CodeBlock>
            <code>{"npm ci\nnpm run desktop"}</code>
          </CodeBlock>
          <p>
            Source access is required. There is no public repository or download
            link yet.
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
