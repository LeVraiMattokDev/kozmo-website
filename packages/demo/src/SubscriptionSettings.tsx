"use client";
import { useEffect, useState } from "react";
import { Check, RefreshCw } from "lucide-react";
import type { SubscriptionConnection } from "@kozmo/types";
import { CopyButton } from "./components";
import type { WorkspaceState } from "./useWorkspace";
import { useModels } from "./useModels";

const services = [
  {
    id: "codex",
    name: "Codex",
    command: "codex login",
    docs: "https://developers.openai.com/codex/auth/",
  },
  {
    id: "claude",
    name: "Claude Code",
    command: "claude auth login",
    docs: "https://code.claude.com/docs/en/authentication",
  },
  {
    id: "gemini",
    name: "Gemini CLI",
    command: "gemini",
    docs: "https://geminicli.com/docs/get-started/authentication/",
  },
] as const;
export function SubscriptionSettings({
  s,
  onConnect,
  onChoose,
}: {
  s: WorkspaceState;
  onConnect: () => void;
  onChoose?: (id: string) => void | Promise<void>;
}) {
  const catalog = useModels(s.adapter);
  const [connections, setConnections] = useState<SubscriptionConnection[]>([]);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState("");
  const [steps, setSteps] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    if (!s.adapter?.listSubscriptions || s.adapter.mode === "demo") {
      setChecking(false);
      return;
    }
    setChecking(true);
    setError("");
    void s.adapter
      .listSubscriptions(abort.signal)
      .then((result) => {
        if (!abort.signal.aborted) setConnections(result);
      })
      .catch((error) => {
        if (!abort.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "Couldn't check CLI accounts. Try again.",
          );
      })
      .finally(() => {
        if (!abort.signal.aborted) setChecking(false);
      });
    return () => abort.abort();
  }, [s.adapter, revision]);
  return (
    <div className="kd-cli-connections">
      <div className="kd-subscription-toolbar">
        <h3>Signed-in accounts</h3>
        <button
          type="button"
          className="kd-button"
          disabled={checking || !s.adapter || s.adapter.mode === "demo"}
          onClick={() => {
            setRevision((n) => n + 1);
            void catalog.refresh();
          }}
        >
          <RefreshCw size={14} />
          Check again
        </button>
      </div>
      <p className="kd-settings-note">
        Official CLIs run on the Core computer. Sign in there; credentials stay
        with the CLI. Account limits still apply.
      </p>
      {!s.adapter && (
        <button type="button" className="kd-button" onClick={onConnect}>
          Connect Kozmo Core
        </button>
      )}
      {s.adapter?.mode === "demo" && (
        <p className="kd-info-banner">
          Demo uses scripted responses. Connect Core to use AI accounts.
        </p>
      )}
      {error && (
        <p role="alert" className="kd-error-text">
          {error}
        </p>
      )}
      <div className="kd-cli-rows">
        {services.map((service) => {
          const connection = connections.find((item) => item.id === service.id);
          const ready =
            connection?.installed &&
            connection.authentication === "authenticated";
          const unknown =
            connection?.installed && connection.authentication === "unknown";
          const status = checking
            ? "Checking on Core…"
            : !connection
              ? "Not checked"
              : !connection.installed
                ? "CLI not installed on Core"
                : ready
                  ? "Signed in"
                  : unknown
                    ? "Sign-in not verified"
                    : "Sign-in needed";
          const use = async () => {
            setPending(service.id);
            setError("");
            try {
              if (onChoose) await onChoose(`${service.id}/default`);
              else {
                await catalog.setDefault(`${service.id}/default`);
                s.setNotice(`${service.name} is the workspace default.`);
              }
            } catch (error) {
              setError(
                error instanceof Error
                  ? error.message
                  : "Couldn't save workspace default.",
              );
            } finally {
              setPending("");
            }
          };
          return (
            <div className="kd-cli-row" key={service.id}>
              <div className="kd-cli-row-main">
                <span className="kd-cli-mark">{service.name.charAt(0)}</span>
                <div>
                  <strong>{service.name}</strong>
                  <small>
                    {ready && <Check size={12} />}
                    {status}
                  </small>
                </div>
                {ready ? (
                  <button
                    type="button"
                    className="kd-button"
                    disabled={!!pending || checking}
                    onClick={() => void use()}
                  >
                    {pending === service.id
                      ? "Saving…"
                      : onChoose
                        ? `Use ${service.name}`
                        : "Use as default"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="kd-button"
                    disabled={checking}
                    onClick={() =>
                      setSteps(steps === service.id ? "" : service.id)
                    }
                  >
                    {unknown
                      ? "Verify connection"
                      : connection && !connection.installed
                        ? "Install CLI"
                        : "Show sign-in steps"}
                  </button>
                )}
              </div>
              {steps === service.id && (
                <div className="kd-cli-steps">
                  <p>
                    {connection && !connection.installed
                      ? "Install this CLI on the computer hosting Core, then check again."
                      : "Run this sign-in command on the computer hosting Core, then check again."}
                  </p>
                  {connection?.installed && (
                    <div className="kd-command-line">
                      <code>{connection.loginCommand}</code>
                      <CopyButton
                        text={connection.loginCommand}
                        label={`Copy ${service.name} sign-in command`}
                      />
                    </div>
                  )}
                  <a
                    href={
                      connection && !connection.installed
                        ? connection.installUrl
                        : connection?.docsUrl || service.docs
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    {connection && !connection.installed
                      ? "Installation guide"
                      : "Sign-in guide"}
                  </a>
                  {unknown && (
                    <button
                      type="button"
                      className="kd-text-btn"
                      disabled={!!pending}
                      onClick={() => void use()}
                    >
                      Try unverified CLI default
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
