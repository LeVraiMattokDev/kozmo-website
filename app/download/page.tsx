import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { CodeBlock } from "../../components/CodeBlock";
import { ProductFigure } from "../../components/ProductFigure";
import { pageMetadata } from "../../lib/metadata";

export const metadata = pageMetadata(
  "Run Kozmo",
  "Kozmo is in beta with no published installer. Build the desktop app from source on Linux, macOS or Windows with Node.js and Rust.",
  "/download/",
);
const platforms = [
  {
    name: "Linux",
    status: "Tested platform",
    text: "Build with Node.js 20+, Rust and the Tauri prerequisites. Setup scripts cover Debian, Ubuntu, Fedora and Enterprise Linux 10.",
    href: "/docs/build-from-source/#linux",
    action: "Read the Linux steps",
  },
  {
    name: "macOS",
    status: "Not yet validated",
    text: "The app is built with Tauri and supports macOS. Builds on real Macs still need validation before a release.",
    href: "/docs/build-from-source/#platforms",
    action: "Read the platform status",
  },
  {
    name: "Windows",
    status: "Not yet validated",
    text: "The Windows build produces an NSIS installer. It still needs validation on real Windows machines before a release.",
    href: "/docs/build-from-source/#platforms",
    action: "Read the platform status",
  },
];
export default function Download() {
  return (
    <SiteShell>
      <header className="page-heading wrap">
        <h1 id="content" tabIndex={-1}>
          Build it
          <br />
          from source.
        </h1>
        <div>
          <p>
            Kozmo is in beta. There is no published installer yet, and access to
            the MIT-licensed source is currently private. With access, the
            desktop app builds on Linux, macOS and Windows.
          </p>
          <Link className="site-button primary" href="/docs/build-from-source/">
            Read the build guide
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
            Install Node.js 20 or newer, a stable Rust toolchain and your
            platform’s Tauri prerequisites. Run these commands from the root of
            the application repository.
          </p>
          <p>
            Then install and sign in to at least one agent CLI, such as Claude
            Code or Codex. Open a project folder, choose that agent and send a
            message.
          </p>
          <Link className="text-link" href="/docs/providers/">
            Set up a provider
          </Link>
        </div>
        <div className="source-command">
          <span className="small-label">In the application source folder</span>
          <CodeBlock>
            <code>{"npm ci\nnpm run tauri dev"}</code>
          </CodeBlock>
          <p>
            Source access is required. There is no public repository or download
            link yet. Automatic updates stay off until signed releases are
            published.
          </p>
        </div>
      </section>
      <section className="home-product wrap" aria-label="What you will see">
        <ProductFigure shot="workspace" />
      </section>
    </SiteShell>
  );
}
