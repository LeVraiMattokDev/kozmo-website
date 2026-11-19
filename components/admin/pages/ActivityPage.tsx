"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { isApiError } from "../../../lib/account/api";
import {
  formatCount,
  formatDateTime,
  isoTime,
} from "../../../lib/account/format";
import { signInHref } from "../../../lib/account/validation";
import {
  ACTIVITY_PERIODS,
  adminApi,
  type Activity,
  type ActivityPeriod,
} from "../../../lib/admin/api";
import { adminErrorMessage } from "../../../lib/admin/errors";
import {
  auditActionLabel,
  describeAccessChange,
  formatIsoDate,
} from "../../../lib/admin/format";
import { Loading } from "../../account/AccountLayout";
import { FormError } from "../../account/Form";
import { useApiData } from "../../account/useApiData";
import { AdminPage } from "../AdminLayout";

function Report({ data }: { data: Activity }) {
  const total = data.daily.reduce((sum, day) => sum + day.registrations, 0);
  return (
    <>
      <section
        className="account-section"
        aria-labelledby="registrations-title"
      >
        <h2 id="registrations-title">Registrations</h2>
        <p>
          {formatCount(total)} new {total === 1 ? "account" : "accounts"} from{" "}
          {formatIsoDate(data.daily[0]?.date ?? "")} to{" "}
          {formatIsoDate(data.daily.at(-1)?.date ?? "")}, by UTC day.
        </p>
        <div
          className="table-scroll"
          role="region"
          aria-label="Registrations, table"
          tabIndex={0}
        >
          <table className="data-table">
            <caption className="sr-only">New accounts per UTC day</caption>
            <thead>
              <tr>
                <th scope="col">Day (UTC)</th>
                <th scope="col" className="number">
                  New accounts
                </th>
              </tr>
            </thead>
            <tbody>
              {[...data.daily].reverse().map((day) => (
                <tr key={day.date}>
                  <th scope="row">
                    <time dateTime={day.date}>{formatIsoDate(day.date)}</time>
                  </th>
                  <td className="number">{formatCount(day.registrations)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="account-section" aria-labelledby="sessions-title">
        <h2 id="sessions-title">Signed-in sessions</h2>
        <dl className="stat-list">
          <div>
            <dt>Browsers</dt>
            <dd>{formatCount(data.sessions.web)}</dd>
          </div>
          <div>
            <dt>Desktop apps</dt>
            <dd>{formatCount(data.sessions.native)}</dd>
          </div>
        </dl>
        <p className="section-note">
          Sessions that have not expired, on accounts that are not disabled.
        </p>
      </section>
      <section className="account-section" aria-labelledby="changes-title">
        <h2 id="changes-title">Recent access changes</h2>
        {data.audit.length ? (
          <div
            className="table-scroll"
            role="region"
            aria-label="Recent access changes, table"
            tabIndex={0}
          >
            <table className="data-table">
              <caption className="sr-only">
                Up to 50 access changes in this period, newest first
              </caption>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Change</th>
                  <th scope="col">How</th>
                </tr>
              </thead>
              <tbody>
                {data.audit.map((entry) => (
                  <tr key={entry.id}>
                    <th scope="row">
                      <time dateTime={isoTime(entry.created_at)}>
                        {formatDateTime(entry.created_at)}
                      </time>
                    </th>
                    <td>{describeAccessChange(entry)}</td>
                    <td>{auditActionLabel(entry.action)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No access changes in this period.</p>
        )}
        <p className="section-note">
          See which accounts changed in <Link href="/admin/users/">Users</Link>.
        </p>
      </section>
    </>
  );
}

function ActivityReport({
  days,
  filter,
}: {
  days: ActivityPeriod;
  filter: ReactNode;
}) {
  // The service answers this request only for an administrator's browser
  // session; its 401 and 403 replies carry no report data.
  const report = useApiData((signal) => adminApi.activity(days, signal));
  const state = report.state;
  if (state.status === "loading") return <Loading>Loading activity…</Loading>;
  if (state.status === "failed") {
    const { error } = state;
    if (isApiError(error) && error.status === 401)
      return (
        <div className="account-prompt">
          <div className="actions">
            <Link
              className="site-button primary"
              href={signInHref("/admin/activity/")}
            >
              Sign in to view account activity
            </Link>
          </div>
        </div>
      );
    if (isApiError(error) && error.status === 403)
      return (
        <div className="account-prompt">
          <FormError>Administrator access is required.</FormError>
          <div className="actions">
            <Link className="site-button" href="/account/">
              Back to your account
            </Link>
          </div>
        </div>
      );
    return (
      <div className="account-prompt">
        <FormError>{adminErrorMessage(error)}</FormError>
        <button type="button" className="site-button" onClick={report.reload}>
          Try again
        </button>
      </div>
    );
  }
  return (
    <>
      {filter}
      <Report data={state.data} />
    </>
  );
}

function Activity() {
  const [days, setDays] = useState<ActivityPeriod>("7");
  const [choice, setChoice] = useState<ActivityPeriod>("7");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDays(choice);
  }
  // The filter appears with a report, so a refused request shows only why.
  const filter = (
    <form className="admin-filters" onSubmit={submit}>
      <div className="field">
        <label htmlFor="activity-period">Period</label>
        <select
          id="activity-period"
          value={choice}
          onChange={(event) => setChoice(event.target.value as ActivityPeriod)}
        >
          {ACTIVITY_PERIODS.map((value) => (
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
  );
  return <ActivityReport key={days} days={days} filter={filter} />;
}

export function ActivityPage() {
  return (
    <AdminPage
      title="Activity."
      lead="New accounts, signed-in sessions and access changes over time."
    >
      <Activity />
    </AdminPage>
  );
}
