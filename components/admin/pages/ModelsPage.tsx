"use client";

import { useRef, useState, type FormEvent } from "react";
import type { Model } from "../../../lib/account/api";
import { billingBasisLabel, formatCount } from "../../../lib/account/format";
import { adminApi, type ModelInput } from "../../../lib/admin/api";
import {
  checkModel,
  modelChanges,
  type Errors,
  type ModelField,
  type ModelForm,
} from "../../../lib/admin/validation";
import {
  Field,
  FormError,
  FormStatus,
  SubmitButton,
  focusFirstInvalid,
} from "../../account/Form";
import { useApiData } from "../../account/useApiData";
import { AdminPage, RequireAdmin } from "../AdminLayout";
import { Dialog, Id, LoadState, useAction } from "../ui";

const loadModels = (signal: AbortSignal) => adminApi.models(signal);

const EMPTY: ModelForm = {
  id: "",
  name: "",
  description: "",
  inputRate: "",
  outputRate: "",
  requestFee: "0",
  maxTokens: "",
  contextLength: "",
  capabilities: "text",
  billingBasis: "provider_cost",
  active: true,
};

function toForm(model: Model): ModelForm {
  return {
    id: model.id,
    name: model.name,
    description: model.description,
    inputRate: String(model.input_rate),
    outputRate: String(model.output_rate),
    requestFee: String(model.request_fee),
    maxTokens: String(model.max_tokens),
    contextLength:
      model.context_length === null ? "" : String(model.context_length),
    capabilities: model.capabilities.join(", "),
    billingBasis: model.billing_basis,
    active: model.active,
  };
}

function toInput(model: Model): Omit<ModelInput, "id"> {
  return {
    name: model.name,
    description: model.description,
    input_rate: model.input_rate,
    output_rate: model.output_rate,
    request_fee: model.request_fee,
    max_tokens: model.max_tokens,
    context_length: model.context_length,
    capabilities: model.capabilities,
    billing_basis: model.billing_basis as ModelInput["billing_basis"],
    active: model.active,
  };
}

function ModelDialog({
  editing,
  open,
  onClose,
  onSaved,
}: {
  /** The model being edited, or null to add one. */
  editing: Model | null;
  open: boolean;
  onClose: () => void;
  onSaved: (model: Model, created: boolean) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<ModelForm>(
    editing ? toForm(editing) : EMPTY,
  );
  const [errors, setErrors] = useState<Errors<ModelField>>({});
  const action = useAction();

  const set = (key: keyof ModelForm) => (value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key in errors)
      setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action.pending) return;
    const checked = checkModel(form);
    if (!checked.ok) {
      setErrors(checked.errors);
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    setErrors({});
    if (editing) {
      const changes = modelChanges(toInput(editing), checked.value);
      if (!Object.keys(changes).length) {
        onClose();
        return;
      }
      const outcome = await action.run(() =>
        adminApi.updateModel(editing.id, changes),
      );
      if (outcome.ok) onSaved(outcome.result.model, false);
    } else {
      const outcome = await action.run(() =>
        adminApi.createModel(checked.value),
      );
      if (outcome.ok) onSaved(outcome.result.model, true);
    }
  }

  return (
    <Dialog
      open={open}
      title={editing ? `Edit ${editing.name}` : "Add a model"}
      onClose={onClose}
    >
      <form
        ref={formRef}
        className="form-stack"
        onSubmit={submit}
        noValidate
        aria-busy={action.pending || undefined}
      >
        {action.failure && <FormError>{action.failure}</FormError>}
        {editing ? (
          <div className="field">
            <span className="field-label" id="model-id-label">
              OpenRouter model ID
            </span>
            <p className="field-value" aria-labelledby="model-id-label">
              <Id>{editing.id}</Id>
            </p>
          </div>
        ) : (
          <Field
            label="OpenRouter model ID"
            name="id"
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="none"
            maxLength={200}
            value={form.id}
            error={errors.id}
            hint="The direct slug, such as provider/model. It cannot be changed later."
            onChange={(event) => set("id")(event.target.value)}
          />
        )}
        <Field
          label="Display name"
          name="name"
          autoComplete="off"
          maxLength={160}
          value={form.name}
          error={errors.name}
          onChange={(event) => set("name")(event.target.value)}
        />
        <Field
          label="Description (optional)"
          name="description"
          autoComplete="off"
          maxLength={2100}
          value={form.description}
          error={errors.description}
          onChange={(event) => set("description")(event.target.value)}
        />
        <div className="form-row">
          <Field
            label="Input rate"
            name="input-rate"
            inputMode="numeric"
            autoComplete="off"
            value={form.inputRate}
            error={errors.inputRate}
            hint="Credits per million input tokens."
            onChange={(event) => set("inputRate")(event.target.value)}
          />
          <Field
            label="Output rate"
            name="output-rate"
            inputMode="numeric"
            autoComplete="off"
            value={form.outputRate}
            error={errors.outputRate}
            hint="Credits per million output tokens."
            onChange={(event) => set("outputRate")(event.target.value)}
          />
        </div>
        <div className="form-row">
          <Field
            label="Request fee"
            name="request-fee"
            inputMode="numeric"
            autoComplete="off"
            value={form.requestFee}
            error={errors.requestFee}
            hint="Credits added to every request."
            onChange={(event) => set("requestFee")(event.target.value)}
          />
          <Field
            label="Max output tokens"
            name="max-tokens"
            inputMode="numeric"
            autoComplete="off"
            value={form.maxTokens}
            error={errors.maxTokens}
            hint="1 to 393,216."
            onChange={(event) => set("maxTokens")(event.target.value)}
          />
        </div>
        <div className="form-row">
          <Field
            label="Context length (optional)"
            name="context-length"
            inputMode="numeric"
            autoComplete="off"
            value={form.contextLength}
            error={errors.contextLength}
            hint="Tokens. At least the output limit."
            onChange={(event) => set("contextLength")(event.target.value)}
          />
          <Field
            label="Capabilities"
            name="capabilities"
            autoComplete="off"
            spellCheck={false}
            value={form.capabilities}
            error={errors.capabilities}
            hint="Separated by commas, such as text, vision."
            onChange={(event) => set("capabilities")(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="billing-basis">Charge based on</label>
          <select
            id="billing-basis"
            value={form.billingBasis}
            aria-describedby="billing-basis-hint"
            onChange={(event) => set("billingBasis")(event.target.value)}
          >
            <option value="provider_cost">
              Provider cost, converted to credits
            </option>
            <option value="tokens">Token rates and request fee</option>
          </select>
          <p className="field-hint" id="billing-basis-hint">
            Either way the hold uses the rates above and the charge never
            exceeds it.
          </p>
        </div>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => set("active")(event.target.checked)}
          />
          Enable this model
        </label>
        {editing?.active && !form.active && (
          <p className="admin-warning">
            Disabling stops new requests to this model at once. Requests already
            admitted still finish.
          </p>
        )}
        <div className="actions">
          <SubmitButton
            pending={action.pending}
            label={editing ? "Save model" : "Add model"}
            pendingLabel="Saving…"
          />
          <button type="button" className="site-button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function Catalog() {
  const models = useApiData(loadModels);
  const [dialog, setDialog] = useState<{ editing: Model | null } | null>(null);
  const [status, setStatus] = useState("");
  const [round, setRound] = useState(0);

  function open(editing: Model | null) {
    setStatus("");
    setRound((value) => value + 1);
    setDialog({ editing });
  }

  return (
    <section className="account-section" aria-labelledby="catalog-title">
      <h2 id="catalog-title">Model catalog</h2>
      <p>
        Every model, including disabled ones. Rates are credits per million
        tokens. Changes apply to requests admitted after you save.
      </p>
      <div className="actions admin-toolbar">
        <button
          type="button"
          className="site-button primary"
          onClick={() => open(null)}
        >
          Add model
        </button>
      </div>
      <FormStatus>{status}</FormStatus>
      <LoadState
        state={models.state}
        onRetry={models.reload}
        loading="Loading models…"
      >
        {(data) =>
          data.models.length ? (
            <div
              className="table-scroll"
              role="region"
              aria-label="Model catalog, table"
              tabIndex={0}
            >
              <table className="data-table model-table">
                <caption className="sr-only">
                  All models with their status and credit rates
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="number">
                      Input
                    </th>
                    <th scope="col" className="number">
                      Output
                    </th>
                    <th scope="col" className="number">
                      Fee
                    </th>
                    <th scope="col" className="number">
                      Max output
                    </th>
                    <th scope="col">Charged by</th>
                    <th scope="col">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.models.map((model) => (
                    <tr key={model.id}>
                      <th scope="row">
                        <span className="model-name">{model.name}</span>
                        <code className="model-id">{model.id}</code>
                        {model.description && (
                          <span className="model-description">
                            {model.description}
                          </span>
                        )}
                      </th>
                      <td>
                        <span className={model.active ? "tag" : "tag muted"}>
                          {model.active ? "Enabled" : "Disabled"}
                        </span>
                      </td>
                      <td className="number">
                        {formatCount(model.input_rate)}
                      </td>
                      <td className="number">
                        {formatCount(model.output_rate)}
                      </td>
                      <td className="number">
                        {formatCount(model.request_fee)}
                      </td>
                      <td className="number">
                        {formatCount(model.max_tokens)}
                        {model.context_length !== null && (
                          <span className="cell-note">
                            of {formatCount(model.context_length)} context
                          </span>
                        )}
                      </td>
                      <td>{billingBasisLabel(model.billing_basis)}</td>
                      <td className="action">
                        <button
                          type="button"
                          className="site-button compact"
                          onClick={() => open(model)}
                        >
                          Edit
                          <span className="sr-only">{` ${model.name}`}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No models yet. Add one to offer it in the desktop app.</p>
          )
        }
      </LoadState>
      {dialog && (
        <ModelDialog
          key={round}
          open
          editing={dialog.editing}
          onClose={() => setDialog(null)}
          onSaved={(model, created) => {
            setDialog(null);
            if (models.state.status === "ready") {
              const list = models.state.data.models;
              models.replace({
                models: created
                  ? [...list, model].sort((a, b) => a.id.localeCompare(b.id))
                  : list.map((item) => (item.id === model.id ? model : item)),
              });
            }
            setStatus(
              created
                ? `Added ${model.name}.`
                : `Saved ${model.name}. It is ${model.active ? "enabled" : "disabled"}.`,
            );
          }}
        />
      )}
    </section>
  );
}

export function ModelsPage() {
  return (
    <AdminPage
      title="Models."
      lead="The paid models Kozmo Cloud offers, and what they cost in credits."
    >
      <RequireAdmin returnPath="/admin/models/">
        {() => <Catalog />}
      </RequireAdmin>
    </AdminPage>
  );
}
