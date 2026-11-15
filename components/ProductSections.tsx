import Link from "next/link";
import { Mascot } from "@kozmo/ui";
import { AgentWorkflow } from "./AgentWorkflow";

export function AgentGallery() {
  return (
    <section className="agent-gallery" aria-labelledby="gallery-heading">
      <div className="gallery-intro" data-reveal>
        <p className="eyebrow">01 / Agents</p>
        <h2 id="gallery-heading">
          A familiar face. <br />A different brief.
        </h2>
        <p>
          Build a team around the work you do. Give each agent a role, a model,
          its own memory, and only the tools it needs.
        </p>
        <Link className="text-link" href="/features/#agents">
          Explore agent settings
        </Link>
      </div>
      <div className="gallery-agents">
        {[
          {
            name: "Nomi",
            kind: "general",
            role: "General",
            text: "Plans your day, answers questions, and looks things up on the web.",
          },
          {
            name: "Atlas",
            kind: "code",
            role: "Code & servers",
            text: "Reads your code and runs commands on your machine or VPS, with your approval.",
          },
          {
            name: "Ada",
            kind: "research",
            role: "Research",
            text: "Searches the web, reads the sources, and cites every link.",
          },
        ].map((agent) => (
          <article
            className={`gallery-agent ${agent.kind}`}
            key={agent.name}
            data-reveal
          >
            <div className="gallery-portrait">
              <Mascot kind={agent.kind} size={150} />
            </div>
            <div className="gallery-agent-heading">
              <h3>{agent.name}</h3>
              <span>{agent.role}</span>
            </div>
            <p>{agent.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
export function DelegationSection() {
  return (
    <section
      className="delegation-section"
      aria-labelledby="delegation-heading"
    >
      <div className="delegation-copy" data-reveal>
        <p className="eyebrow">05 / Delegation</p>
        <h2 id="delegation-heading">
          One brief. <br />A team of agents.
        </h2>
        <p>
          A larger job can become several smaller tasks. Keep the parent
          conversation and each delegated task connected, with a visible state
          for every part.
        </p>
        <p>
          Explore the sequence below. Live delegation depends on the
          capabilities of your connected backend.
        </p>
        <Link className="text-link" href="/docs/architecture/">
          How the workspace connects
        </Link>
      </div>
      <AgentWorkflow />
    </section>
  );
}
export function ProductFAQ() {
  return (
    <section className="product-faq" aria-labelledby="faq-heading">
      <div data-reveal>
        <p className="eyebrow">06 / FAQ</p>
        <h2 id="faq-heading">Before you start.</h2>
        <p>Kozmo is in beta. Here is what you can try today.</p>
      </div>
      <div className="faq-items">
        {[
          [
            "Can an agent really use my computer?",
            <>
              Yes, when you turn on its Terminal capability. Each command runs
              on your computer or the agent’s SSH server and waits for your
              approval by default. You can loosen that per tool in Settings →
              Tools.
            </>,
          ],
          [
            "How do agents browse the web?",
            <>
              Core searches the web and downloads pages as text, then gives the
              agent the results and links. Pages are treated as untrusted data.
              Addresses on your private network ask for approval first.
            </>,
          ],
          [
            "What does an agent remember?",
            <>
              Each agent has its own memory. It can propose a new memory during
              a task; nothing is saved until you approve it. You can edit or
              delete memories at any time.
            </>,
          ],
          [
            "Can it work on my VPS?",
            <>
              Yes. Point an agent’s terminal at a server over SSH. Core uses
              your existing SSH keys or agent and never asks for a password. You
              can also run Core on the server and connect the app over HTTPS.
            </>,
          ],
          [
            "Do I need another AI subscription?",
            <>
              Kozmo does not sell inference or include credits. Connect an
              eligible account through its official CLI or add an API key. Your
              provider’s model access, billing, and limits still apply.
            </>,
          ],
          [
            "Can I try it without installing anything?",
            <>
              Yes.{" "}
              <Link href="/demo/" prefetch={false}>
                Open the demo
              </Link>{" "}
              to explore agents and conversations with scripted responses. It
              does not call a model, the network, or a terminal.
            </>,
          ],
        ].map(([question, answer], index) => (
          <details key={index}>
            <summary>{question}</summary>
            <div>{answer}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
