import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { Logo } from "@kozmo/ui";
import WorkspacePreview from "../../components/WorkspacePreview";
import "@kozmo/demo/styles.css";

export const metadata = {
  title: "Demo",
  description:
    "Try Kozmo's agents in your browser with scripted responses. No account, model, or network access is used.",
};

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
        <p className="demo-note">
          Scripted demo. No model, network request or command is used.
        </p>
        <Link className="demo-download" href="/download/">
          <Download aria-hidden="true" size={14} />
          Install Kozmo
        </Link>
      </header>
      <div className="demo-stage">
        <WorkspacePreview />
      </div>
    </main>
  );
}
