"use client";

import Link from "next/link";
import { api, type Model } from "../../../lib/account/api";
import { errorMessage } from "../../../lib/account/errors";
import { billingBasisLabel, formatCount } from "../../../lib/account/format";
import {
  AccountNav,
  AccountPage,
  Loading,
  RequireAccount,
} from "../AccountLayout";
import { FormError } from "../Form";
import { useApiData } from "../useApiData";

const loadModels = (signal: AbortSignal) => api.models(signal);

function ModelTable({ models }: { models: Model[] }) {
  if (!models.length) return <p>No Cloud models are enabled.</p>;
  return (
    <div
      className="table-scroll"
      role="region"
      aria-labelledby="rates-title"
      tabIndex={0}
    >
      <table className="data-table model-table stack-table" role="table">
        <caption className="sr-only">
          Credit rates per model. Token rates are credits per million tokens.
        </caption>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              Model
            </th>
            <th role="columnheader" scope="col" className="number">
              Input
            </th>
            <th role="columnheader" scope="col" className="number">
              Output
            </th>
            <th role="columnheader" scope="col" className="number">
              Request fee
            </th>
            <th role="columnheader" scope="col" className="number">
              Max output
            </th>
            <th role="columnheader" scope="col">
              Charged by
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {models.map((model) => (
            <tr role="row" key={model.id}>
              <th role="rowheader" scope="row">
                <span className="model-name">{model.name}</span>
                <code className="model-id">{model.id}</code>
                {model.description && (
                  <span className="model-description">{model.description}</span>
                )}
              </th>
              <td role="cell" data-label="Input" className="number">
                {formatCount(model.input_rate)}
              </td>
              <td role="cell" data-label="Output" className="number">
                {formatCount(model.output_rate)}
              </td>
              <td role="cell" data-label="Request fee" className="number">
                {formatCount(model.request_fee)}
              </td>
              <td role="cell" data-label="Max output" className="number">
                {formatCount(model.max_tokens)}
                {model.context_length !== null && (
                  <span className="cell-note">
                    of {formatCount(model.context_length)} context
                  </span>
                )}
              </td>
              <td role="cell" data-label="Charged by">
                {billingBasisLabel(model.billing_basis)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Prices() {
  const models = useApiData(loadModels);
  if (models.state.status === "loading")
    return <Loading>Loading model prices…</Loading>;
  if (models.state.status === "failed")
    return (
      <div className="account-prompt">
        <FormError>{errorMessage(models.state.error, "models")}</FormError>
        <button type="button" className="site-button" onClick={models.reload}>
          Try again
        </button>
      </div>
    );
  return <ModelTable models={models.state.data.models} />;
}

export function PricingPage() {
  return (
    <AccountPage
      title="Model prices."
      lead="The models Kozmo Cloud offers and what they cost in credits."
      aside={<AccountNav />}
    >
      <section className="account-section" aria-labelledby="rates-title">
        <h2 id="rates-title">Cloud model rates</h2>
        <p>
          Input and output rates are credits per million tokens. Before a send,
          the desktop app shows an estimate from these rates and the request
          fee. When you confirm, it holds that many credits and returns what the
          reply did not use.
        </p>
        <RequireAccount
          returnPath="/pricing/"
          prompt="Sign in to see the models Kozmo Cloud offers and their credit prices."
        >
          {(profile) => <Prices key={profile.id} />}
        </RequireAccount>
      </section>
      <section className="account-section" aria-labelledby="charges-title">
        <h2 id="charges-title">What you are charged</h2>
        <p>
          <strong>Token rates</strong>: the rates above, applied to the tokens
          the provider reports, plus the request fee.{" "}
          <strong>Provider cost</strong>: what OpenRouter reports for the
          request, converted to credits. Either way the charge never exceeds the
          hold, and the rest returns to your balance.
        </p>
        <p>
          <Link href="/docs/kozmo-cloud/">How Kozmo Cloud works</Link>
        </p>
      </section>
    </AccountPage>
  );
}
