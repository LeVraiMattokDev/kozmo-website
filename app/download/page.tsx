import Link from "next/link";
import { SiteShell } from "../../components/SiteChrome";
import { CodeBlock } from "../../components/CodeBlock";
import { ProductFigure } from "../../components/ProductFigure";
import { pageMetadata } from "../../lib/metadata";

export const metadata = pageMetadata(
  "Build Kozmo from source",
  "No Kozmo installer is published yet. With access to the source, build and run the desktop app with Node.js on Linux, Windows or macOS, and see what each platform’s installers will be.",
  "/download/",
);

const platforms = [
  {
    name: "Linux",
    status: "Tested for real",
    text: "Builds deb, rpm, pacman and AppImage packages for x86-64 and arm64. Bots’ computers run on Podman or Docker Engine.",
    href: "/docs/container-engines/#linux",
    action: "Container engines on Linux",
  },
  {
    name: "Windows",
    status: "Not tried yet",
    text: "Builds an installer and a portable zip for Windows 10 and 11, x64 and arm64. Bots’ computers run in WSL 2 with Docker Desktop or Podman Desktop.",
    href: "/docs/container-engines/#windows",
    action: "Container engines on Windows",
  },
  {
    name: "macOS",
    status: "Not tried yet",
    text: "Builds a dmg for Apple silicon and Intel Macs, macOS 12 and later. Bots’ computers run on Docker Desktop, OrbStack, Colima or Podman Desktop.",
    href: "/docs/container-engines/#macos",
    action: "Container engines on macOS",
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
            Kozmo is early, and no installer is published yet. The source, under
            the MIT license, is not public yet either. With access to it, the
            app builds and runs with Node.js.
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
            Install Node.js 22.13 or newer and npm. In the application folder,
            the first command installs the dependencies and downloads Electron;
            the second starts Kozmo.
          </p>
          <p>
            For bots with their own computers, install and start a container
            engine too. Kozmo finds it by itself. Without one, bots can still
            work in a folder on your machine.
          </p>
          <Link className="text-link" href="/docs/">
            Get started
          </Link>
        </div>
        <div className="source-command">
          <span className="small-label">In the application folder</span>
          <CodeBlock>
            <code>{"npm install\nnpm run dev"}</code>
          </CodeBlock>
          <p>
            <code>npm run package</code> builds unsigned installers for the
            platform you run it on.
          </p>
        </div>
      </section>
      <section className="feature-story wrap" id="coming">
        <div className="story-copy">
          <h2>What is coming.</h2>
          <p>
            Releases will be drafted with every installer and a{" "}
            <code>SHA256SUMS.txt</code> file to check downloads, and published
            by hand after they have been tried.
          </p>
          <p>
            Until Windows and macOS builds are signed, Windows SmartScreen and
            macOS Gatekeeper will warn the first time you open Kozmo. Kozmo does
            not update itself.
          </p>
        </div>
        <div className="story-detail">
          <h3>Where your data will live.</h3>
          <p>
            Your bots, conversations and settings are kept in one folder, which
            uninstalling leaves in place: <code>~/.config/Kozmo</code> on Linux,{" "}
            <code>%APPDATA%\Kozmo</code> on Windows and{" "}
            <code>~/Library/Application Support/Kozmo</code> on macOS. Bots’
            computers live in your container engine.
          </p>
          <Link className="text-link" href="/docs/build-from-source/#data">
            Where your data lives
          </Link>
        </div>
      </section>
      <section className="home-product wrap" aria-label="What you will see">
        <ProductFigure shot="conversation" />
      </section>
    </SiteShell>
  );
}
