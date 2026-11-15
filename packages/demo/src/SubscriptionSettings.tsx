"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, Check, RefreshCw, Terminal } from "lucide-react";
import type { SubscriptionConnection } from "@kozmo/types";
import { CopyButton } from "./components";
import type { WorkspaceState } from "./useWorkspace";

const services = [
  {
    id: "codex",
    name: "Codex",
    description: "Use the ChatGPT account signed in to Codex CLI.",
    command: "codex login",
    docs: "https://developers.openai.com/codex/auth/",
  },
  {
    id: "claude",
    name: "Claude Code",
    description: "Use your account through the official Claude Code CLI.",
    command: "claude auth login",
    docs: "https://code.claude.com/docs/en/authentication",
  },
  {
    id: "gemini",
    name: "Gemini CLI",
    description: "Use the Google account signed in to Gemini CLI.",
    command: "gemini",
    docs: "https://geminicli.com/docs/get-started/authentication/",
  },
] as const;

export function SubscriptionSettings({
  s,
  onConnect,
}: {
  s: WorkspaceState;
  onConnect: () => void;
}) {
  const [connections, setConnections] = useState<SubscriptionConnection[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [supported, setSupported] = useState(false);
  const remote = s.adapter?.mode === "remote";

  useEffect(() => {
    const controller = new AbortController();
    const client = s.adapter;
    setConnections([]);
    setError("");
    setSupported(false);
    setChecking(false);
    if (!client || client.mode === "demo") return;
    setChecking(true);
    void (async () => {
      try {
        const status = await client.status(controller.signal);
        if (
          !status.capabilities.includes("subscriptions") ||
          !client.listSubscriptions
        ) {
          setError(
            "This backend does not provide subscription connections. Connect the Kozmo local service to use your signed-in CLIs.",
          );
          return;
        }
        const result = await client.listSubscriptions(controller.signal);
        if (!controller.signal.aborted) {
          setConnections(result);
          setSupported(true);
          await s.refresh(client);
        }
      } catch (error) {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "Could not check connections. Try again.",
          );
      } finally {
        if (!controller.signal.aborted) setChecking(false);
      }
    })();
    return () => controller.abort();
  }, [s.adapter, revision]);

  return (
    <>
      <p className="kd-settings-note">
        Bring the accounts you already use. Kozmo talks to the official CLIs on
        the computer running its local service. Sign in there; your account
        credentials never go into the website.
      </p>
      {!remote && (
        <div className="kd-subscription-intro">
          <Terminal size={20} aria-hidden="true" />
          <div>
            <strong>Connect your computer first</strong>
            <p>
              Start the local service from the Kozmo source, then enter its
              address and access token.
            </p>
            <div className="kd-command-line">
              <code>npm run dev:core</code>
              <CopyButton
                text="npm run dev:core"
                label="Copy local service command"
              />
            </div>
            <button className="kd-button primary" onClick={onConnect}>
              Connect local service
            </button>
          </div>
        </div>
      )}
      <div className="kd-subscription-toolbar">
        <p role="status">
          {checking
            ? "Checking official CLIs…"
            : supported
              ? "Connection check complete. Account limits still apply."
              : "Accounts are checked after connecting a local service."}
        </p>
        {remote && (
          <button
            className="kd-button"
            disabled={checking || s.busy}
            onClick={() => setRevision((n) => n + 1)}
          >
            <RefreshCw size={14} aria-hidden="true" />
            Check again
          </button>
        )}
      </div>
      {error && (
        <p className="kd-error-text" role="alert">
          {error}
        </p>
      )}
      <div className="kd-subscription-list">
        {services.map((service) => {
          const connection = connections.find((item) => item.id === service.id);
          const ready =
            connection?.installed && connection.authentication !== "required";
          const status = !connection
            ? "Not checked"
            : !connection.installed
              ? "CLI not installed"
              : connection.authentication === "authenticated"
                ? "Signed in"
                : connection.authentication === "required"
                  ? "Sign-in needed"
                  : "CLI found · Sign-in not verified";
          return (
            <section className="kd-subscription-card" key={service.id}>
              <div className="kd-subscription-heading">
                <h3>{service.name}</h3>
                <span
                  className={
                    connection?.authentication === "authenticated"
                      ? "kd-account-status ready"
                      : "kd-account-status"
                  }
                >
                  {connection?.authentication === "authenticated" && (
                    <Check size={12} aria-hidden="true" />
                  )}
                  {status}
                </span>
              </div>
              <p>{service.description}</p>
              <div className="kd-command-line">
                <code>{service.command}</code>
                <CopyButton
                  text={service.command}
                  label={`Copy ${service.name} sign-in command`}
                />
              </div>
              <div className="kd-subscription-actions">
                <a href={service.docs} target="_blank" rel="noreferrer">
                  Setup guide <ArrowUpRight size={13} aria-hidden="true" />
                </a>
                {ready && (
                  <button
                    className="kd-button"
                    disabled={s.busy || checking}
                    onClick={() => {
                      s.newChat();
                      s.setModel(`${service.id}/default`);
                    }}
                  >
                    Use {service.name}
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <p className="kd-settings-note">
        A subscription is subject to the provider’s eligibility and usage
        limits. The browser demo uses sample responses. Use Chats for
        conversations and Tasks for work with permitted tools. File attachments
        and scheduled runs are not available.
      </p>
    </>
  );
}
