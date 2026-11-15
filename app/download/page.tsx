import Link from "next/link";
import { Monitor, Apple, Terminal, ArrowUpRight, Code2 } from "lucide-react";
import { SiteShell } from "../../components/SiteChrome";
export const metadata = { title: "Download" };
export default function Download() {
  return (
    <SiteShell>
      <div className="page-heading">
        <h1 id="content" tabIndex={-1}>
          Run Kozmo on your computer.
        </h1>
        <p>
          You can run Kozmo from source or try the browser demo. Installers for
          Windows, macOS, and Linux are in development.
        </p>
        <Link className="site-button primary" href="/demo/" prefetch={false}>
          Try the demo in your browser
        </Link>
      </div>
      <div className="download-grid">
        {[
          {
            name: "macOS",
            icon: Apple,
            detail: "Apple silicon & Intel",
            format: "DMG installer",
          },
          {
            name: "Windows",
            icon: Monitor,
            detail: "Windows 10 and later",
            format: "MSI / NSIS installer",
          },
          {
            name: "Linux",
            icon: Terminal,
            detail: "Desktop Linux",
            format: "AppImage / Debian package",
          },
        ].map((os) => (
          <section className="download-platform" key={os.name}>
            <os.icon aria-hidden="true" size={34} strokeWidth={1.2} />
            <h2>{os.name}</h2>
            <p>{os.detail}</p>
            <span className="download-status">No published installer</span>
            <small>Planned format: {os.format}</small>
          </section>
        ))}
      </div>
      <section className="developer-download">
        <div>
          <Code2 aria-hidden="true" size={24} />
          <h2>Prefer to build it yourself?</h2>
          <p>
            Build the native app with Node.js 26+, Rust, and your platform’s
            Tauri prerequisites. Run npm run desktop from the source directory.
            Core starts automatically with the app.
          </p>
        </div>
        <Link className="site-button" href="/docs/install/">
          Read the build guide <ArrowUpRight aria-hidden="true" size={15} />
        </Link>
      </section>
      <div className="download-footnote">
        <h3>What is available today?</h3>
        <p>
          The source includes the website, desktop workspace, and local service
          for your agent CLIs and configured model APIs. Native bundles include
          their own Core runtime. No desktop installer is published yet.
        </p>
      </div>
    </SiteShell>
  );
}
