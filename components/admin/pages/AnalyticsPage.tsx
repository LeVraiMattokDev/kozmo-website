"use client";

import { useState, type FormEvent } from "react";
import { formatCount } from "../../../lib/account/format";
import {
  adminApi,
  ANALYTICS_EVENTS,
  ANALYTICS_PERIODS,
  type AnalyticsEvent,
  type AnalyticsPeriod,
  type AnalyticsReport,
  type DesktopReport,
} from "../../../lib/admin/api";
import {
  desktopValueLabel,
  eventLabel,
  formatIsoDate,
  type DesktopGroup,
} from "../../../lib/admin/format";
import { useApiData } from "../../account/useApiData";
import { AdminPage, RequireAdmin } from "../AdminLayout";
import { LoadState } from "../ui";

const loadDesktop = (signal: AbortSignal) => adminApi.desktop(signal);

interface Filters {
  days: AnalyticsPeriod;
  event: AnalyticsEvent | null;
}

function DailyTable({ report }: { report: AnalyticsReport }) {
  const events = report.event ? [report.event] : [...ANALYTICS_EVENTS];
  const byDate = new Map<string, Map<string, number | null>>();
  for (const point of report.series) {
    if (!byDate.has(point.date)) byDate.set(point.date, new Map());
    byDate.get(point.date)!.set(point.event, point.accounts);
  }
  const dates = [...byDate.keys()].sort().reverse();
  return (
    <>
      <p>
        From {formatIsoDate(report.start)} to {formatIsoDate(report.end)}, by
        UTC day. Today is not included. A dash means fewer than{" "}
        {formatCount(report.minimum_accounts)} accounts, or none, so the count
        is withheld. An account can count on several days and in several
        columns, so the cells do not add up to people.
      </p>
      <div
        className="table-scroll"
        role="region"
        aria-label="Reporting accounts per day, table"
        tabIndex={0}
      >
        <table className="data-table">
          <caption className="sr-only">
            Accounts that reported each event per UTC day, newest first
          </caption>
          <thead>
            <tr>
              <th scope="col">Day (UTC)</th>
              {events.map((event) => (
                <th key={event} scope="col" className="number">
                  {eventLabel(event)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dates.map((date) => (
              <tr key={date}>
                <th scope="row">
                  <time dateTime={date}>{formatIsoDate(date)}</time>
                </th>
                {events.map((event) => {
                  const value = byDate.get(date)?.get(event) ?? null;
                  return (
                    <td key={event} className="number">
                      {value === null ? (
                        <>
                          <span aria-hidden="true">–</span>
                          <span className="sr-only">Withheld</span>
                        </>
                      ) : (
                        formatCount(value)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Daily() {
  const [filters, setFilters] = useState<Filters>({ days: "7", event: null });
  const [days, setDays] = useState<AnalyticsPeriod>("7");
  const [event, setEvent] = useState<string>("");
  function submit(submitted: FormEvent<HTMLFormElement>) {
    submitted.preventDefault();
    setFilters({ days, event: (event || null) as AnalyticsEvent | null });
  }
  return (
    <section className="account-section" aria-labelledby="daily-title">
      <h2 id="daily-title">Reporting accounts per day</h2>
      <form className="admin-filters" onSubmit={submit}>
        <div className="field">
          <label htmlFor="analytics-days">Date range</label>
          <select
            id="analytics-days"
            value={days}
            onChange={(change) =>
              setDays(change.target.value as AnalyticsPeriod)
            }
          >
            {ANALYTICS_PERIODS.map((value) => (
              <option key={value} value={value}>
                Last {value} days
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="analytics-event">Event</label>
          <select
            id="analytics-event"
            value={event}
            onChange={(change) => setEvent(change.target.value)}
          >
            <option value="">All events</option>
            {ANALYTICS_EVENTS.map((value) => (
              <option key={value} value={value}>
                {eventLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="site-button">
          Apply filters
        </button>
      </form>
      <DailyReport key={`${filters.days}-${filters.event}`} filters={filters} />
    </section>
  );
}

function DailyReport({ filters }: { filters: Filters }) {
  const report = useApiData((signal) =>
    adminApi.analytics(filters.days, filters.event, signal),
  );
  return (
    <LoadState
      state={report.state}
      onRetry={report.reload}
      loading="Loading the daily report…"
    >
      {(data) => <DailyTable report={data} />}
    </LoadState>
  );
}

const GROUPS: { key: DesktopGroup; title: string; column: string }[] = [
  { key: "os", title: "Operating systems", column: "Operating system" },
  { key: "release", title: "Releases", column: "Release" },
  { key: "feature", title: "Features", column: "Feature" },
];

function GroupTable({
  report,
  group,
  titleId,
  column,
  empty,
}: {
  report: DesktopReport;
  group: DesktopGroup;
  titleId: string;
  column: string;
  empty: string;
}) {
  const rows = report.groups[group] ?? [];
  if (!rows.length) return <p>{empty}</p>;
  return (
    <div className="table-scroll">
      <table className="data-table" aria-labelledby={titleId}>
        <thead>
          <tr>
            <th scope="col">{column}</th>
            <th scope="col" className="number">
              Account-days
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.value}>
              <th scope="row">{desktopValueLabel(group, row.value)}</th>
              <td className="number">{formatCount(row.account_days)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Weekly() {
  const report = useApiData(loadDesktop);
  return (
    <LoadState
      state={report.state}
      onRetry={report.reload}
      loading="Loading last week…"
    >
      {(data) => (
        <>
          <section
            className="account-section"
            aria-labelledby="providers-title"
          >
            <h2 id="providers-title">Providers used last complete week</h2>
            <p>
              Agent integrations that finished or failed a turn from{" "}
              {formatIsoDate(data.start)} to {formatIsoDate(data.end)} (Monday
              to Sunday, UTC). Each count is account-days: days with fewer than{" "}
              {formatCount(data.minimum_accounts)} accounts are left out and the
              sum is rounded down to a multiple of{" "}
              {formatCount(data.minimum_accounts)}.
            </p>
            <GroupTable
              report={data}
              group="provider"
              titleId="providers-title"
              column="Provider"
              empty="No provider reached the reporting minimum last week."
            />
            <p className="section-note">
              Provider subscription and plan details are unavailable. Desktops
              report only which integration ran.
            </p>
          </section>
          <section className="account-section" aria-labelledby="desktop-title">
            <h2 id="desktop-title">Desktops last complete week</h2>
            {GROUPS.map((group) => (
              <div key={group.key} className="admin-group">
                <h3 className="admin-subheading" id={`group-${group.key}`}>
                  {group.title}
                </h3>
                <GroupTable
                  report={data}
                  group={group.key}
                  titleId={`group-${group.key}`}
                  column={group.column}
                  empty="Nothing reached the reporting minimum."
                />
              </div>
            ))}
          </section>
        </>
      )}
    </LoadState>
  );
}

export function AnalyticsPage() {
  return (
    <AdminPage
      title="Analytics."
      lead="Counts from desktops whose owners turned on usage analytics."
    >
      <RequireAdmin
        returnPath="/admin/analytics/"
        signedOut="Sign in with an administrator account to view analytics."
        denied="This account needs administrator access to view analytics."
      >
        {() => (
          <>
            <Daily />
            <Weekly />
          </>
        )}
      </RequireAdmin>
    </AdminPage>
  );
}
