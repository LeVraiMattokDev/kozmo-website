"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { takeNotice } from "../../../lib/account/notice";
import { useAccount } from "../../../lib/account/session";
import { AccountPage, Loading } from "../AccountLayout";
import { RegisterForm, SignInForm } from "../AuthForms";
import { FormStatus } from "../Form";
import { useReturnPath } from "../useReturnPath";

function CloudAside() {
  return (
    <aside className="account-note">
      <span className="small-label">Kozmo Cloud</span>
      <p>
        An account is optional. It adds paid models in the desktop app, paid for
        with credits, and keeps one Komet look for all your desktops.
      </p>
      <p>
        <Link className="text-link" href="/docs/kozmo-cloud/">
          How Kozmo Cloud works
        </Link>
      </p>
    </aside>
  );
}

function useLeaveWhenSignedIn(next: string) {
  const router = useRouter();
  const account = useAccount();
  useEffect(() => {
    if (account.status === "signed-in") router.replace(next);
  }, [account.status, next, router]);
  return account;
}

export function LoginPage() {
  const router = useRouter();
  const next = useReturnPath();
  const account = useLeaveWhenSignedIn(next);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => setNotice(takeNotice()), []);
  const registerHref =
    next === "/account/"
      ? "/register/"
      : `/register/?next=${encodeURIComponent(next)}`;
  return (
    <AccountPage
      title="Sign in."
      lead="Use your Kozmo account to manage credits, sessions and your Komet look."
      aside={<CloudAside />}
    >
      {account.status === "signed-in" ? (
        <Loading>Opening your account…</Loading>
      ) : (
        <section className="account-section" aria-labelledby="sign-in-title">
          <h2 id="sign-in-title">Sign in to Kozmo</h2>
          <FormStatus>{notice}</FormStatus>
          <SignInForm onSignedIn={() => router.replace(next)} />
          <p className="form-footer">
            New to Kozmo? <Link href={registerHref}>Create an account</Link>
          </p>
        </section>
      )}
    </AccountPage>
  );
}

export function RegisterPage() {
  const router = useRouter();
  const next = useReturnPath();
  const account = useLeaveWhenSignedIn(next);
  const loginHref =
    next === "/account/"
      ? "/login/"
      : `/login/?next=${encodeURIComponent(next)}`;
  return (
    <AccountPage
      title="Create an account."
      lead="A Kozmo account starts with zero credits. Your provider sign-ins keep working without one."
      aside={<CloudAside />}
    >
      {account.status === "signed-in" ? (
        <Loading>Opening your account…</Loading>
      ) : (
        <section className="account-section" aria-labelledby="register-title">
          <h2 id="register-title">Create a Kozmo account</h2>
          <RegisterForm
            onRegistered={() => router.replace(next)}
            signInHref={loginHref}
          />
          <p className="form-footer">
            Already have an account? <Link href={loginHref}>Sign in</Link>
          </p>
          <p className="form-footer">
            <Link href="/privacy/#kozmo-cloud">What your account stores</Link>
          </p>
        </section>
      )}
    </AccountPage>
  );
}
