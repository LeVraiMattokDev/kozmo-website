import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@kozmo/ui";
import WorkspacePreview from "../../components/WorkspacePreview";
import "@kozmo/demo/styles.css";

import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Try the browser demo",
  "Explore Kozmo’s sample workspace with scripted responses and tool activity. No model account or API key needed. Demo records stay in your browser.",
  "/demo/",
);

export default function Demo() {
  return (
    <main className="demo-page">
      <header className="demo-bar">
        <Link
          href="/"
          className="demo-back"
          aria-label="Back to the Kozmo website"
        >
          <ArrowLeft aria-hidden="true" size={15} />
          <Logo size={20} />
        </Link>
        <p className="demo-note">Scripted demo. No live model or tools.</p>
        <Link className="demo-download" href="/docs/install/">
          Build guide
        </Link>
      </header>
      <noscript>
        <p className="demo-noscript">
          The interactive demo needs JavaScript.{" "}
          <Link href="/features/">Read what the desktop app can do</Link>.
        </p>
      </noscript>
      <div className="demo-stage">
        <WorkspacePreview />
      </div>
    </main>
  );
}
