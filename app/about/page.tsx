import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Mascot } from "@kozmo/ui";
import { SiteShell } from "../../components/SiteChrome";
export const metadata = { title: "About" };
export default function About() {
  return (
    <SiteShell>
      <div className="about-hero">
        <div className="page-heading">
          <h1 id="content" tabIndex={-1}>
            One workspace for
            <br /> your AI accounts.
          </h1>
          <p>
            Kozmo lets you use your Codex, Claude Code, and Gemini accounts from
            the same interface, with agents and projects you can configure.
          </p>
        </div>
        <div className="about-mascot" aria-hidden="true">
          <Mascot size={320} />
        </div>
      </div>
      <article className="prose about-prose">
        <h2>Why build Kozmo?</h2>
        <p>
          Switching AI services often means changing interfaces and looking for
          the right conversation again. Kozmo groups conversations by project
          and gives each agent its own instructions.
        </p>
        <p>
          The interface runs in a browser or desktop window. A local service
          calls the official agent CLIs on your computer. You can also connect
          another backend that implements the Kozmo API.
        </p>
        <h2>What is available now?</h2>
        <p>
          Kozmo is available in source under the MIT license. The browser demo
          uses clearly marked sample data. The local service connects text
          conversations to your signed-in Codex, Claude Code, and Gemini CLIs.
          Explicit tasks support workspace file tools and delegated agents.
          Signed releases for all platforms and a public repository are still to
          come.
        </p>
        <p>
          Kozmo is an independent project. It is not affiliated with Nous
          Research, Hermes Agent, or any model provider.
        </p>
        <Link className="text-link" href="/docs/architecture/">
          Read about the architecture{" "}
          <ArrowUpRight aria-hidden="true" size={15} />
        </Link>
      </article>
    </SiteShell>
  );
}
