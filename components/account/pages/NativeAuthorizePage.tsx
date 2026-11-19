"use client";

import Link from "next/link";
import { Monitor } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, isApiError, type Profile } from "../../../lib/account/api";
import { errorMessage } from "../../../lib/account/errors";
import {
  refreshAccount,
  setSignedOut,
  useAccount,
} from "../../../lib/account/session";
import {
  approvedRedirect,
  deniedRedirect,
  parseNativeRequest,
  type NativeRequest,
} from "../../../lib/account/validation";
import {
  AccountPage,
  Loading,
  ServiceError,
  ServiceUnavailable,
} from "../AccountLayout";
import { RegisterForm, SignInForm } from "../AuthForms";
import { FormError } from "../Form";

// The desktop app stops listening for the callback after five minutes.
const REQUEST_LIFETIME_MS = 5 * 60 * 1000;

type Page =
  | { status: "reading" }
  | { status: "invalid" }
  | { status: "framed" }
  | { status: "ready"; request: NativeRequest };

function RequestSummary({ request }: { request: NativeRequest }) {
  return (
    <div className="native-request">
      <Monitor size={28} aria-hidden="true" />
      <div>
        <p className="native-request-title">
          Kozmo desktop app on this computer
        </p>
        <p>
          Waiting on local port {request.port}. The app can then read your
          profile, balance, model prices and sessions, send paid messages you
          confirm, redeem promo codes and save your Komet look.
        </p>
      </div>
    </div>
  );
}

function Approve({
  request,
  profile,
}: {
  request: NativeRequest;
  profile: Profile;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [pending, setPending] = useState(false);
  const [returning, setReturning] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);

  useEffect(() => heading.current?.focus(), []);

  async function allow() {
    if (pending || returning) return;
    setPending(true);
    setFailure(null);
    try {
      const reply = await api.nativeAuthorize(
        request.challenge,
        request.state,
        request.redirectUri,
      );
      const target = approvedRedirect(request, reply.redirect_uri);
      if (!target) {
        setFailure(
          "Kozmo Cloud sent an unexpected reply. Start again from the Kozmo app.",
        );
        setPending(false);
        return;
      }
      setReturning(true);
      // Replace this page so Back cannot resubmit the request.
      window.location.replace(target);
    } catch (error) {
      setPending(false);
      if (isApiError(error) && error.code === "authentication_required") {
        setSignedOut();
        return;
      }
      setFailure(errorMessage(error, "native"));
    }
  }

  async function switchAccount() {
    if (switching) return;
    setSwitching(true);
    try {
      await api.logout();
      setSignedOut();
    } catch (error) {
      setFailure(errorMessage(error, "load"));
      setSwitching(false);
    }
  }

  if (returning)
    return (
      <section className="account-section" aria-labelledby="returning-title">
        <h2 id="returning-title">Returning to Kozmo</h2>
        <p role="status">
          Your browser is handing the sign-in to the desktop app. You can close
          this tab once Kozmo shows your account.
        </p>
      </section>
    );

  return (
    <section className="account-section" aria-labelledby="approve-title">
      <h2 id="approve-title" ref={heading} tabIndex={-1}>
        Signed in as
      </h2>
      <p className="native-account">
        {profile.name && (
          <span className="native-account-name">{profile.name}</span>
        )}
        <span>{profile.email}</span>
      </p>
      <RequestSummary request={request} />
      <p>
        Only allow this if you just chose <strong>Sign in with browser</strong>{" "}
        in Kozmo. You can revoke the desktop app later in{" "}
        <Link href="/account/sessions/">Sessions</Link>.
      </p>
      {failure && <FormError>{failure}</FormError>}
      <div className="actions">
        <button
          type="button"
          className="site-button primary"
          onClick={allow}
          aria-disabled={pending || undefined}
        >
          {pending && <span className="spinner" aria-hidden="true" />}
          {pending ? "Allowing…" : "Allow desktop sign-in"}
        </button>
        <a className="site-button" href={deniedRedirect(request)}>
          Cancel
        </a>
      </div>
      <p className="form-footer">
        Not you?{" "}
        <button type="button" className="inline-link" onClick={switchAccount}>
          {switching ? "Signing out…" : "Use another account"}
        </button>
      </p>
    </section>
  );
}

function SignInFirst({ request }: { request: NativeRequest }) {
  const [registering, setRegistering] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus();
  }, [registering]);

  return (
    <section className="account-section" aria-labelledby="native-auth-title">
      <h2 id="native-auth-title" ref={heading} tabIndex={-1}>
        {registering ? "Create a Kozmo account" : "Sign in to continue"}
      </h2>
      <RequestSummary request={request} />
      {registering ? (
        <RegisterForm
          onRegistered={() => undefined}
          onSignIn={() => setRegistering(false)}
        />
      ) : (
        <SignInForm onSignedIn={() => undefined} />
      )}
      <div className="form-footer native-switch">
        {registering ? (
          <>
            Already have an account?{" "}
            <button
              type="button"
              className="inline-link"
              onClick={() => setRegistering(false)}
            >
              Sign in instead
            </button>
          </>
        ) : (
          <>
            New to Kozmo?{" "}
            <button
              type="button"
              className="inline-link"
              onClick={() => setRegistering(true)}
            >
              Create an account
            </button>
          </>
        )}
      </div>
      <div className="actions native-cancel">
        <a className="site-button" href={deniedRedirect(request)}>
          Cancel
        </a>
      </div>
    </section>
  );
}

function Problem({ title, children }: { title: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section className="account-section" aria-labelledby="problem-title">
      <h2 id="problem-title" ref={heading} tabIndex={-1}>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function NativeAuthorizePage() {
  const account = useAccount();
  const [page, setPage] = useState<Page>({ status: "reading" });
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (window.top !== window.self) {
      setPage({ status: "framed" });
      return;
    }
    const request = parseNativeRequest(window.location.search);
    setPage(request ? { status: "ready", request } : { status: "invalid" });
    const timer = window.setTimeout(
      () => setExpired(true),
      REQUEST_LIFETIME_MS,
    );
    return () => window.clearTimeout(timer);
  }, []);

  let content: ReactNode;
  if (page.status === "reading")
    content = <Loading>Reading the sign-in request…</Loading>;
  else if (page.status === "framed")
    content = (
      <Problem title="Open this page directly">
        <p>
          For your safety, desktop sign-in only works in its own browser tab.
        </p>
      </Problem>
    );
  else if (page.status === "invalid")
    content = (
      <Problem title="This sign-in link is not valid">
        <p>
          It is incomplete or was changed. In Kozmo, open{" "}
          <strong>Kozmo Cloud</strong> and choose{" "}
          <strong>Sign in with browser</strong> again.
        </p>
      </Problem>
    );
  else if (expired)
    content = (
      <Problem title="This sign-in request has expired">
        <p>
          The desktop app stopped waiting. In Kozmo, choose{" "}
          <strong>Sign in with browser</strong> again to get a new request.
        </p>
      </Problem>
    );
  else if (account.status === "loading")
    content = <Loading>Checking your account…</Loading>;
  else if (account.status === "unavailable") content = <ServiceUnavailable />;
  else if (account.status === "error")
    content = <ServiceError onRetry={() => void refreshAccount()} />;
  else if (account.status === "signed-out")
    content = <SignInFirst request={page.request} />;
  else
    content = (
      <Approve
        key={account.profile.id}
        request={page.request}
        profile={account.profile}
      />
    );

  return (
    <AccountPage
      title="Desktop sign-in."
      lead="Connect the Kozmo desktop app to your Kozmo Cloud account."
      aside={
        <aside className="account-note">
          <span className="small-label">How this works</span>
          <p>
            Your password stays in the browser. The desktop app receives its own
            sign-in, kept in your system keyring, and never sees your password.
          </p>
        </aside>
      }
    >
      {content}
    </AccountPage>
  );
}
