"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api, type Session } from "../../../lib/account/api";
import { errorMessage, isSignedOut } from "../../../lib/account/errors";
import {
  formatDate,
  formatDateTime,
  isoTime,
  sessionLabel,
} from "../../../lib/account/format";
import { setSignedOut } from "../../../lib/account/session";
import {
  AccountNav,
  AccountPage,
  Loading,
  RequireAccount,
} from "../AccountLayout";
import { FormError, FormStatus } from "../Form";
import { useApiData } from "../useApiData";

const loadSessions = (signal: AbortSignal) => api.sessions(signal);

function SessionsContent() {
  const router = useRouter();
  const sessions = useApiData(loadSessions);
  const [pending, setPending] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  if (sessions.state.status === "loading")
    return <Loading>Loading sessions…</Loading>;
  if (sessions.state.status === "failed")
    return (
      <div className="account-prompt">
        <FormError>{errorMessage(sessions.state.error, "sessions")}</FormError>
        <button type="button" className="site-button" onClick={sessions.reload}>
          Try again
        </button>
      </div>
    );
  const list = sessions.state.data.sessions;

  async function revoke(session: Session) {
    if (pending) return;
    setPending(session.id);
    setFailure(null);
    setStatus("");
    try {
      await api.revokeSession(session.id);
      if (session.current) {
        setSignedOut();
        router.replace("/login/");
        return;
      }
      sessions.replace({
        sessions: list.filter((item) => item.id !== session.id),
      });
      setStatus(`${sessionLabel(session)} session revoked.`);
      heading.current?.focus();
    } catch (error) {
      if (isSignedOut(error)) setSignedOut();
      setFailure(errorMessage(error, "sessions"));
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="account-section" aria-labelledby="sessions-title">
      <h2 id="sessions-title" ref={heading} tabIndex={-1}>
        Active sessions
      </h2>
      <p>
        Browser sessions last 7 days and desktop app sessions 30 days. Revoking
        a desktop app signs it out the next time it contacts Kozmo Cloud. A
        message it already sent can still finish.
      </p>
      {failure && <FormError>{failure}</FormError>}
      <FormStatus>{status}</FormStatus>
      <div
        className="table-scroll"
        role="region"
        aria-label="Active sessions, table"
        tabIndex={0}
      >
        <table className="data-table stack-table" role="table">
          <caption className="sr-only">Active sessions, newest first</caption>
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                Device
              </th>
              <th role="columnheader" scope="col">
                Signed in
              </th>
              <th role="columnheader" scope="col">
                Expires
              </th>
              <th role="columnheader" scope="col">
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {list.map((session) => (
              <tr role="row" key={session.id}>
                <th role="rowheader" scope="row">
                  {sessionLabel(session)}
                  {session.current && <span className="tag">This browser</span>}
                </th>
                <td role="cell" data-label="Signed in">
                  <time dateTime={isoTime(session.created_at)}>
                    {formatDateTime(session.created_at)}
                  </time>
                </td>
                <td role="cell" data-label="Expires">
                  <time dateTime={isoTime(session.expires_at)}>
                    {formatDate(session.expires_at)}
                  </time>
                </td>
                <td role="cell" data-label="" className="action">
                  <button
                    type="button"
                    className="site-button compact"
                    onClick={() => revoke(session)}
                    aria-disabled={pending !== null || undefined}
                  >
                    {pending === session.id && (
                      <span className="spinner" aria-hidden="true" />
                    )}
                    {session.current ? "Sign out" : "Revoke session"}
                    <span className="sr-only">
                      {`: ${sessionLabel(session)}, signed in ${formatDateTime(session.created_at)}`}
                    </span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SessionsPage() {
  return (
    <AccountPage
      title="Sessions."
      lead="Every browser and desktop app signed in to your account."
      aside={<AccountNav />}
    >
      <RequireAccount returnPath="/account/sessions/">
        {(profile) => <SessionsContent key={profile.id} />}
      </RequireAccount>
    </AccountPage>
  );
}
