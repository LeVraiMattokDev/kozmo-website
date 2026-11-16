import { useState } from "react";
import { Check, KeyRound, RefreshCw } from "lucide-react";
import type { WorkspaceState } from "./useWorkspace";
import { ModelPicker } from "./ModelPicker";
import { useModels } from "./useModels";

/** The website shows the model workflow without collecting account details. */
export function ModelsProviders({
  s,
  onConnect: _onConnect,
  onDone,
}: {
  s: WorkspaceState;
  onConnect: () => void;
  onDone?: () => void;
}) {
  const catalog = useModels(s.adapter);
  const [message, setMessage] = useState("");
  return (
    <div className="kd-models-providers">
      <article className="kd-provider-connection">
        <div className="kd-provider-connection-head">
          <KeyRound size={18} />
          <div>
            <h3>Demo model</h3>
            <small>
              <Check size={12} /> Ready · Scripted playback
            </small>
          </div>
        </div>
        <p>
          No account or API key is needed. Responses, delegation and tool
          activity are scripted in this browser. No model, network request or
          command is run.
        </p>
        <label className="kd-field">
          <span>Workspace default model</span>
          <ModelPicker
            value={catalog.workspaceDefault}
            onChange={catalog.setDefault}
            models={catalog.models}
            providers={s.data.providers}
            loading={catalog.loading}
            error={catalog.error}
            recentScope="demo"
            scope="Workspace default"
            onRefresh={catalog.refresh}
          />
        </label>
        <p className="kd-settings-note">
          Bots and chats can follow this default or save their own selection.
        </p>
        <button
          className="kd-button"
          type="button"
          onClick={async () => {
            await catalog.refresh();
            setMessage(
              "Scripted Demo model is ready. No provider was contacted.",
            );
          }}
        >
          <RefreshCw size={14} />
          Refresh demo models
        </button>
      </article>
      <article className="kd-provider-connection">
        <h3>Use your own AI in the desktop app</h3>
        <p>
          Provider accounts, subscriptions, API keys and local models are
          available in the desktop app. This website never connects real
          accounts or stores credentials.
        </p>
        <button
          type="button"
          className="kd-button"
          onClick={async () => {
            try {
              await s.adapter?.validateProvider?.({ kind: "openai" });
            } catch (error) {
              setMessage(
                error instanceof Error
                  ? error.message
                  : "Provider validation is available in the desktop app.",
              );
            }
          }}
        >
          Validate provider
        </button>
      </article>
      {message && (
        <p className="kd-settings-note" role="status">
          {message}
        </p>
      )}
      {onDone && (
        <div className="kd-setup-finish">
          <button type="button" className="kd-button primary" onClick={onDone}>
            Return to chat
          </button>
        </div>
      )}
    </div>
  );
}
