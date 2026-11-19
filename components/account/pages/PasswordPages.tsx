"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, isApiError } from "../../../lib/account/api";
import { errorMessage } from "../../../lib/account/errors";
import { refreshAccount } from "../../../lib/account/session";
import {
  emailError,
  newPasswordError,
  normalizeEmail,
  PASSWORD_MIN,
  readResetToken,
} from "../../../lib/account/validation";
import { AccountPage, Loading } from "../AccountLayout";
import { ShowPassword } from "../AuthForms";
import { Field, FormError, SubmitButton, focusFirstInvalid } from "../Form";

function PasswordAside() {
  return (
    <aside className="account-note">
      <span className="small-label">Reset links</span>
      <p>
        A reset link works once, for 30 minutes. Changing your password signs
        out every browser and desktop app that uses your account.
      </p>
    </aside>
  );
}

export function ForgotPasswordPage() {
  const form = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const result = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (sentTo) result.current?.focus();
  }, [sentTo]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const found = emailError(email);
    setChecked(true);
    setError(found);
    setFailure(null);
    if (found) {
      requestAnimationFrame(() => focusFirstInvalid(form.current));
      return;
    }
    setPending(true);
    try {
      const address = normalizeEmail(email);
      await api.forgotPassword(address);
      setSentTo(address);
    } catch (reason) {
      setFailure(errorMessage(reason, "forgot"));
    } finally {
      setPending(false);
    }
  }

  return (
    <AccountPage
      title="Reset your password."
      lead="Enter the email address of your Kozmo account and we will send you a reset link."
      aside={<PasswordAside />}
    >
      {sentTo ? (
        <section className="account-section" aria-labelledby="sent-title">
          <h2 id="sent-title" ref={result} tabIndex={-1}>
            Check your email
          </h2>
          <p>
            If an account uses <strong>{sentTo}</strong>, a reset link is on its
            way. It works for 30 minutes. Check your spam folder if it does not
            arrive.
          </p>
          <div className="actions">
            <Link className="site-button primary" href="/login/">
              Back to sign in
            </Link>
            <button
              type="button"
              className="site-button"
              onClick={() => setSentTo(null)}
            >
              Use another address
            </button>
          </div>
        </section>
      ) : (
        <section className="account-section" aria-labelledby="forgot-title">
          <h2 id="forgot-title">Send a reset link</h2>
          <form
            ref={form}
            className="form-stack"
            // POST, so a submit before the page script runs never puts the
            // address or password in the URL, history or server logs.
            method="post"
            onSubmit={submit}
            noValidate
            aria-busy={pending || undefined}
          >
            {failure && <FormError>{failure}</FormError>}
            <Field
              label="Email address"
              type="email"
              name="email"
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              error={error}
              onChange={(event) => {
                setEmail(event.target.value);
                if (checked) setError(emailError(event.target.value));
              }}
            />
            <div className="actions">
              <SubmitButton
                pending={pending}
                label="Send reset link"
                pendingLabel="Sending…"
              />
            </div>
          </form>
          <p className="form-footer">
            Remembered it? <Link href="/login/">Sign in</Link>
          </p>
        </section>
      )}
    </AccountPage>
  );
}

type ResetState = "reading" | "missing" | "ready" | "done";

export function ResetPasswordPage() {
  const form = useRef<HTMLFormElement>(null);
  // The token lives only in memory, after it is removed from the address bar.
  const token = useRef<string | null>(null);
  const [state, setState] = useState<ResetState>("reading");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [pending, setPending] = useState(false);
  const done = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    function read() {
      const hash = window.location.hash;
      if (!hash && token.current) return;
      const value = readResetToken(hash);
      if (hash) {
        // Keep the token out of history, bookmarks and screenshots.
        window.history.replaceState(
          window.history.state,
          "",
          window.location.pathname,
        );
      }
      token.current = value;
      setFailure(null);
      setExpired(false);
      setState(value ? "ready" : "missing");
    }
    read();
    // A link opened again in this tab only changes the fragment.
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    if (state === "done") done.current?.focus();
  }, [state]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !token.current) return;
    const found = newPasswordError(password);
    setChecked(true);
    setError(found);
    setFailure(null);
    if (found) {
      requestAnimationFrame(() => focusFirstInvalid(form.current));
      return;
    }
    setPending(true);
    try {
      await api.resetPassword(token.current, password);
      token.current = null;
      setPassword("");
      setState("done");
      // Every session of the account was revoked, possibly including this one.
      void refreshAccount();
    } catch (reason) {
      setExpired(isApiError(reason) && reason.code === "invalid_request");
      setFailure(errorMessage(reason, "reset"));
    } finally {
      setPending(false);
    }
  }

  return (
    <AccountPage
      title="Choose a new password."
      lead="Your new password replaces the old one on every device."
      aside={<PasswordAside />}
    >
      {state === "reading" && <Loading>Reading your reset link…</Loading>}
      {state === "missing" && (
        <section className="account-section" aria-labelledby="missing-title">
          <h2 id="missing-title">This link is incomplete</h2>
          <p>
            Open the reset link from your email again, or request a new one.
            Links work once, for 30 minutes.
          </p>
          <div className="actions">
            <Link className="site-button primary" href="/forgot-password/">
              Request a new link
            </Link>
          </div>
        </section>
      )}
      {state === "done" && (
        <section className="account-section" aria-labelledby="done-title">
          <h2 id="done-title" ref={done} tabIndex={-1}>
            Password changed
          </h2>
          <p>
            Sign in with your new password. Desktop apps that used this account
            need to sign in again too.
          </p>
          <div className="actions">
            <Link className="site-button primary" href="/login/">
              Sign in
            </Link>
          </div>
        </section>
      )}
      {state === "ready" && (
        <section className="account-section" aria-labelledby="reset-title">
          <h2 id="reset-title">Set a new password</h2>
          <form
            ref={form}
            className="form-stack"
            // POST, so a submit before the page script runs never puts the
            // address or password in the URL, history or server logs.
            method="post"
            onSubmit={submit}
            noValidate
            aria-busy={pending || undefined}
          >
            {failure && (
              <FormError>
                {failure}
                {expired && (
                  <>
                    {" "}
                    <Link href="/forgot-password/">Request a new link</Link>
                  </>
                )}
              </FormError>
            )}
            <Field
              label="New password"
              type={shown ? "text" : "password"}
              name="new-password"
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN}
              value={password}
              error={error}
              hint={`At least ${PASSWORD_MIN} characters.`}
              onChange={(event) => {
                setPassword(event.target.value);
                if (checked) setError(newPasswordError(event.target.value));
              }}
            />
            <ShowPassword shown={shown} onChange={setShown} />
            <div className="actions">
              <SubmitButton
                pending={pending}
                label="Change password"
                pendingLabel="Changing password…"
              />
            </div>
          </form>
        </section>
      )}
    </AccountPage>
  );
}
