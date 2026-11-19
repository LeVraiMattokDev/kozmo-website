"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Profile } from "../../lib/account/api";
import { refreshAccount, useAccount } from "../../lib/account/session";
import { signInHref } from "../../lib/account/validation";
import { SiteShell } from "../SiteChrome";
import { SignOutButton } from "./SignOutButton";

export function AccountPage({
  title,
  lead,
  aside,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <SiteShell>
      <header className="page-heading account-heading wrap">
        <h1 id="content" tabIndex={-1}>
          {title}
        </h1>
        {lead && <p>{lead}</p>}
      </header>
      <div className="account-layout wrap">
        <div className="account-aside">{aside}</div>
        <div className="account-main">{children}</div>
      </div>
    </SiteShell>
  );
}

const ACCOUNT_LINKS = [
  ["Overview", "/account/"],
  ["Wallet", "/account/wallet/"],
  ["Sessions", "/account/sessions/"],
  ["Settings", "/account/settings/"],
  ["Komet look", "/komets/"],
  ["Model prices", "/pricing/"],
] as const;

export function AccountNav() {
  const path = usePathname();
  const account = useAccount();
  return (
    <nav className="account-nav" aria-label="Account">
      <span className="small-label">Your account</span>
      <ul>
        {ACCOUNT_LINKS.map(([label, href]) => (
          <li key={href}>
            <Link href={href} aria-current={path === href ? "page" : undefined}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
      {account.status === "signed-in" && (
        <div className="account-nav-sign-out">
          <SignOutButton />
          <p className="section-note">
            Signs out this browser only. Revoke desktop apps in Sessions.
          </p>
        </div>
      )}
    </nav>
  );
}

export function Loading({ children = "Loading…" }: { children?: ReactNode }) {
  return (
    <p className="account-loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {children}
    </p>
  );
}

export function SignInPrompt({
  returnPath,
  children = "Sign in to your Kozmo account to continue.",
}: {
  returnPath: string;
  children?: ReactNode;
}) {
  const next = signInHref(returnPath);
  return (
    <div className="account-prompt">
      <p>{children}</p>
      <div className="actions">
        <Link className="site-button primary" href={next}>
          Sign in
        </Link>
        <Link
          className="site-button"
          href={next.replace("/login/", "/register/")}
        >
          Create an account
        </Link>
      </div>
    </div>
  );
}

export function ServiceUnavailable() {
  return (
    <div className="account-prompt">
      <p>
        Kozmo Cloud is not available on this address. Accounts work on{" "}
        <a href="https://kozmo.ch/account/">kozmo.ch</a>.
      </p>
    </div>
  );
}

export function ServiceError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="account-prompt" role="alert">
      <p>Could not reach Kozmo Cloud. Check your connection and try again.</p>
      <button type="button" className="site-button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

/** Renders its children only for a signed-in account. */
export function RequireAccount({
  returnPath,
  prompt,
  children,
}: {
  returnPath: string;
  prompt?: ReactNode;
  children: (profile: Profile) => ReactNode;
}) {
  const account = useAccount();
  switch (account.status) {
    case "loading":
      return <Loading>Checking your account…</Loading>;
    case "signed-out":
      return <SignInPrompt returnPath={returnPath}>{prompt}</SignInPrompt>;
    case "unavailable":
      return <ServiceUnavailable />;
    case "error":
      return <ServiceError onRetry={() => void refreshAccount()} />;
    case "signed-in":
      return <>{children(account.profile)}</>;
  }
}
