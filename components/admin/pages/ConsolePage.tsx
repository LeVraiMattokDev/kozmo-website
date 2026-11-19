"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatCount } from "../../../lib/account/format";
import { adminApi, type ChatTotals } from "../../../lib/admin/api";
import {
  formatExact,
  formatSignedExact,
  formatUsd,
  reservationStateLabel,
} from "../../../lib/admin/format";
import { useApiData } from "../../account/useApiData";
import { AdminPage, RequireAdmin } from "../AdminLayout";
import { LoadState } from "../ui";

const loadStats = (signal: AbortSignal) => adminApi.stats(signal);

const STATES = ["pending", "unknown", "settled", "released", "reconciled"];

function totalRequests(totals: ChatTotals) {
  return STATES.reduce((sum, state) => sum + (totals.requests[state] ?? 0), 0);
}

const SECTIONS = [
  [
    "Finance",
    "/admin/finance/",
    "Credits granted and charged per day, and upstream cost per model.",
  ],
  [
    "Settlement",
    "/admin/settlement/",
    "Credit conversion, chat quotas and holds that need a decision.",
  ],
  [
    "Models",
    "/admin/models/",
    "The paid models the desktop app can use, with their rates.",
  ],
  [
    "Promo codes",
    "/admin/promos/",
    "Create codes that add credits, and turn them off.",
  ],
  [
    "Adjustments",
    "/admin/adjustments/",
    "Add or remove credits on one account, with a reason.",
  ],
  [
    "Users",
    "/admin/users/",
    "Accounts, roles and access, and the record of access changes.",
  ],
  [
    "Activity",
    "/admin/activity/",
    "Registrations, signed-in sessions and recent access changes.",
  ],
  [
    "Analytics",
    "/admin/analytics/",
    "Counts from desktops that opted in to usage analytics.",
  ],
] as const;

function Stats() {
  const stats = useApiData(loadStats);
  return (
    <LoadState
      state={stats.state}
      onRetry={stats.reload}
      loading="Loading totals…"
    >
      {(data) => (
        <>
          <section className="account-section" aria-labelledby="wallets-title">
            <h2 id="wallets-title">Wallet totals</h2>
            <dl className="stat-list">
              <div>
                <dt>Spendable credits</dt>
                <dd>{formatExact(data.balance)}</dd>
              </div>
              <div>
                <dt>Held credits</dt>
                <dd>{formatExact(data.reserved)}</dd>
              </div>
            </dl>
            <dl className="detail-list">
              <div>
                <dt>Wallets</dt>
                <dd>{formatExact(data.wallets)}</dd>
              </div>
              <div>
                <dt>Granted by promo codes</dt>
                <dd>{formatExact(data.promo_credits)} credits</dd>
              </div>
              <div>
                <dt>Net adjustments</dt>
                <dd>{formatSignedExact(data.adjustment_credits)} credits</dd>
              </div>
            </dl>
            <p className="section-note">
              Totals since the service started, as recorded now.
            </p>
          </section>
          <section className="account-section" aria-labelledby="usage-title">
            <h2 id="usage-title">Paid requests</h2>
            <dl className="detail-list">
              <div>
                <dt>Requests</dt>
                <dd>{formatExact(totalRequests(data))}</dd>
              </div>
              {STATES.map((state) => (
                <div key={state}>
                  <dt>{reservationStateLabel(state)}</dt>
                  <dd>{formatExact(data.requests[state] ?? 0)}</dd>
                </div>
              ))}
              <div>
                <dt>Credits charged</dt>
                <dd>{formatExact(data.charged)}</dd>
              </div>
              <div>
                <dt>Rated but not collected</dt>
                <dd>{formatExact(data.unbilled_credits)} credits</dd>
              </div>
              <div>
                <dt>OpenRouter cost reported</dt>
                <dd>
                  {formatUsd(data.openrouter_spend_usd)} over{" "}
                  {formatCount(data.openrouter_cost_reports)} reports
                </dd>
              </div>
            </dl>
            {data.requests.pending + data.requests.unknown > 0 && (
              <p className="section-note">
                Some holds are pending or have an unknown outcome.{" "}
                <Link href="/admin/settlement/">Review them in Settlement</Link>
                .
              </p>
            )}
          </section>
          <section className="account-section" aria-labelledby="by-model-title">
            <h2 id="by-model-title">By model</h2>
            {data.by_model.length ? (
              <div
                className="table-scroll"
                role="region"
                aria-label="By model, table"
                tabIndex={0}
              >
                <table className="data-table">
                  <caption className="sr-only">
                    Paid requests and charges per model, since the service
                    started
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Model</th>
                      <th scope="col" className="number">
                        Requests
                      </th>
                      <th scope="col" className="number">
                        Charged
                      </th>
                      <th scope="col" className="number">
                        Not collected
                      </th>
                      <th scope="col" className="number">
                        Prompt tokens
                      </th>
                      <th scope="col" className="number">
                        Output tokens
                      </th>
                      <th scope="col" className="number">
                        OpenRouter cost
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.by_model.map((row) => (
                      <tr key={row.model}>
                        <th scope="row">
                          <code className="admin-id">{row.model}</code>
                        </th>
                        <td className="number">
                          {formatExact(totalRequests(row))}
                        </td>
                        <td className="number">{formatExact(row.charged)}</td>
                        <td className="number">
                          {formatExact(row.unbilled_credits)}
                        </td>
                        <td className="number">
                          {formatExact(row.prompt_tokens)}
                        </td>
                        <td className="number">
                          {formatExact(row.completion_tokens)}
                        </td>
                        <td className="number">
                          {formatUsd(row.openrouter_spend_usd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No paid requests yet.</p>
            )}
          </section>
        </>
      )}
    </LoadState>
  );
}

export function ConsolePage() {
  return (
    <AdminPage
      title="Console."
      lead="Run Kozmo Cloud: credits, models, promo codes and accounts."
    >
      <RequireAdmin returnPath="/admin/">
        {() => (
          <>
            <Stats />
            <section className="account-section" aria-labelledby="tools-title">
              <h2 id="tools-title">Console pages</h2>
              <ul className="link-list">
                {SECTIONS.map(([label, href, text]) => (
                  <li key={href}>
                    <Link href={href}>
                      <span>{label}</span>
                      <small>{text}</small>
                      <ArrowRight size={20} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </RequireAdmin>
    </AdminPage>
  );
}
