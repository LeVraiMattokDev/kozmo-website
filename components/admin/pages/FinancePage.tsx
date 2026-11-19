"use client";

import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { formatCount } from "../../../lib/account/format";
import {
  adminApi,
  FINANCE_PERIODS,
  type FinanceCredits,
  type FinanceModelDay,
  type FinancePeriod,
} from "../../../lib/admin/api";
import {
  formatDecimal,
  formatIsoDate,
  formatSeconds,
  formatSignedDecimal,
  formatUsd,
  reservationStateLabel,
} from "../../../lib/admin/format";
import { FormError } from "../../account/Form";
import { AdminPage, RequireAdmin } from "../AdminLayout";
import { LoadState, MoreButton, usePaged } from "../ui";

function Credits({
  credits,
  start,
  end,
}: {
  credits: FinanceCredits;
  start: string;
  end: string;
}) {
  return (
    <>
      <section className="account-section" aria-labelledby="credits-title">
        <h2 id="credits-title">Global credits</h2>
        <dl className="stat-list">
          <div>
            <dt>Spendable now</dt>
            <dd>{formatDecimal(credits.spendable_credits)}</dd>
          </div>
          <div>
            <dt>Held now</dt>
            <dd>{formatDecimal(credits.held_credits)}</dd>
          </div>
        </dl>
        <dl className="detail-list">
          <div>
            <dt>Granted by promo codes</dt>
            <dd>{formatDecimal(credits.totals.promo_credits)} credits</dd>
          </div>
          <div>
            <dt>Net adjustments</dt>
            <dd>
              {formatSignedDecimal(credits.totals.adjustment_credits)} credits
            </dd>
          </div>
          <div>
            <dt>Charged for requests</dt>
            <dd>{formatDecimal(credits.totals.charged_credits)} credits</dd>
          </div>
        </dl>
        <p className="section-note">
          From {formatIsoDate(start)} to {formatIsoDate(end)} in UTC, including
          today so far. Movements count on the day they were posted.
        </p>
      </section>
      <section className="account-section" aria-labelledby="daily-title">
        <h2 id="daily-title">Credits per day</h2>
        <div
          className="table-scroll"
          role="region"
          aria-label="Credits per day, table"
          tabIndex={0}
        >
          <table className="data-table">
            <caption className="sr-only">
              Credits granted, adjusted and charged per UTC day, newest first
            </caption>
            <thead>
              <tr>
                <th scope="col">Day (UTC)</th>
                <th scope="col" className="number">
                  Promo codes
                </th>
                <th scope="col" className="number">
                  Adjustments
                </th>
                <th scope="col" className="number">
                  Charged
                </th>
              </tr>
            </thead>
            <tbody>
              {credits.daily.map((day) => (
                <tr key={day.date}>
                  <th scope="row">
                    <time dateTime={day.date}>{formatIsoDate(day.date)}</time>
                  </th>
                  <td className="number">{formatDecimal(day.promo_credits)}</td>
                  <td className="number">
                    {formatSignedDecimal(day.adjustment_credits)}
                  </td>
                  <td className="number">
                    {formatDecimal(day.charged_credits)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function outcomes(row: FinanceModelDay) {
  return Object.entries(row.outcomes)
    .filter(([, count]) => count > 0)
    .map(
      ([state, count]) =>
        `${formatCount(count)} ${reservationStateLabel(state).toLowerCase()}`,
    )
    .join(", ");
}

function ModelDays({
  rows,
  more,
}: {
  rows: FinanceModelDay[];
  more: ReactNode;
}) {
  return (
    <section className="account-section" aria-labelledby="models-title">
      <h2 id="models-title">Requests per model and day</h2>
      <p>
        Each request counts once, on the day it was admitted. Errors include
        recorded failures, unknown outcomes and provider rejections. The average
        cost is per account charged that day.
      </p>
      {rows.length ? (
        <div
          className="table-scroll"
          role="region"
          aria-label="Requests per model and day, table"
          tabIndex={0}
        >
          <table className="data-table">
            <caption className="sr-only">
              Requests, outcomes and upstream cost per model and UTC day, newest
              first
            </caption>
            <thead>
              <tr>
                <th scope="col">Model and day</th>
                <th scope="col" className="number">
                  Requests
                </th>
                <th scope="col">Outcomes</th>
                <th scope="col" className="number">
                  Errors
                </th>
                <th scope="col" className="number">
                  Mean settlement
                </th>
                <th scope="col" className="number">
                  Upstream cost
                </th>
                <th scope="col" className="number">
                  Accounts charged
                </th>
                <th scope="col" className="number">
                  Average per account
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.date}~${row.model}`}>
                  <th scope="row">
                    <code className="admin-id">{row.model}</code>
                    <span className="cell-note">
                      <time dateTime={row.date}>{formatIsoDate(row.date)}</time>
                    </span>
                  </th>
                  <td className="number">{formatCount(row.requests)}</td>
                  <td>{outcomes(row)}</td>
                  <td className="number">{formatCount(row.errors)}</td>
                  <td className="number">
                    {formatSeconds(row.mean_settlement_seconds)}
                  </td>
                  <td className="number">
                    {formatUsd(row.upstream_usd)}
                    <span className="cell-note">
                      {formatCount(row.cost_reports)}{" "}
                      {row.cost_reports === 1 ? "report" : "reports"}
                    </span>
                  </td>
                  <td className="number">{formatCount(row.billed_accounts)}</td>
                  <td className="number">
                    {formatUsd(row.average_upstream_usd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No paid requests in this period.</p>
      )}
      {more}
    </section>
  );
}

interface Report {
  start: string;
  end: string;
  credits: FinanceCredits | null;
}

function FinanceReport({ days }: { days: FinancePeriod }) {
  const [report, setReport] = useState<Report | null>(null);
  const load = useCallback(
    async (after: string | null, signal?: AbortSignal) => {
      const page = await adminApi.finance(days, after, signal);
      if (after === null)
        setReport({ start: page.start, end: page.end, credits: page.credits });
      return { items: page.models, next: page.next_after };
    },
    [days],
  );
  const list = usePaged<FinanceModelDay, string>(load);
  return (
    <LoadState
      state={list.state}
      onRetry={list.reload}
      loading="Loading the report…"
    >
      {(data) => (
        <>
          {report?.credits && (
            <Credits
              credits={report.credits}
              start={report.start}
              end={report.end}
            />
          )}
          <ModelDays
            rows={data.items}
            more={
              <>
                {list.moreError && <FormError>{list.moreError}</FormError>}
                {data.next !== null && (
                  <MoreButton
                    label="Show older days"
                    pending={list.more}
                    onClick={list.loadMore}
                  />
                )}
              </>
            }
          />
        </>
      )}
    </LoadState>
  );
}

function Finance() {
  const [days, setDays] = useState<FinancePeriod>("7");
  const [choice, setChoice] = useState<FinancePeriod>("7");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDays(choice);
  }
  return (
    <>
      <form className="admin-filters" onSubmit={submit}>
        <div className="field">
          <label htmlFor="finance-period">Period</label>
          <select
            id="finance-period"
            value={choice}
            onChange={(event) => setChoice(event.target.value as FinancePeriod)}
          >
            {FINANCE_PERIODS.map((value) => (
              <option key={value} value={value}>
                Last {value} days
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="site-button">
          Show period
        </button>
      </form>
      <FinanceReport key={days} days={days} />
    </>
  );
}

export function FinancePage() {
  return (
    <AdminPage
      title="Finance."
      lead="Credits granted and charged, and what requests cost upstream."
    >
      <RequireAdmin returnPath="/admin/finance/">
        {() => <Finance />}
      </RequireAdmin>
    </AdminPage>
  );
}
