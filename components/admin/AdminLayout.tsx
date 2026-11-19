"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Profile } from "../../lib/account/api";
import { refreshAccount, useAccount } from "../../lib/account/session";
import { signInHref } from "../../lib/account/validation";
import {
  AccountNav,
  Loading,
  ServiceError,
  ServiceUnavailable,
} from "../account/AccountLayout";
import { SiteShell } from "../SiteChrome";

export const ADMIN_LINKS = [
  ["Overview", "/admin/"],
  ["Finance", "/admin/finance/"],
  ["Settlement", "/admin/settlement/"],
  ["Models", "/admin/models/"],
  ["Promo codes", "/admin/promos/"],
  ["Adjustments", "/admin/adjustments/"],
  ["Users", "/admin/users/"],
  ["Activity", "/admin/activity/"],
  ["Analytics", "/admin/analytics/"],
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="account-nav admin-nav" aria-label="Console">
      <span className="small-label">Operator console</span>
      <ul>
        {ADMIN_LINKS.map(([label, href]) => (
          <li key={href}>
            <Link href={href} aria-current={path === href ? "page" : undefined}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The console navigation for administrators, the account one for others. */
function Aside() {
  const account = useAccount();
  if (account.status === "signed-in" && account.profile.role === "admin")
    return <AdminNav />;
  return <AccountNav />;
}

/** The frame of every console page: wide content beside the console menu. */
export function AdminPage({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <SiteShell>
      <header className="page-heading account-heading wrap">
        <h1 id="content" tabIndex={-1}>
          {title}
        </h1>
        <p>{lead}</p>
      </header>
      <div className="account-layout admin-layout wrap">
        <div className="account-aside">
          <Aside />
        </div>
        <div className="account-main admin-main">{children}</div>
      </div>
    </SiteShell>
  );
}

export function AdminSignIn({
  returnPath,
  children,
}: {
  returnPath: string;
  children: ReactNode;
}) {
  return (
    <div className="account-prompt">
      <p>{children}</p>
      <div className="actions">
        <Link className="site-button primary" href={signInHref(returnPath)}>
          Sign in
        </Link>
      </div>
    </div>
  );
}

export function AdminDenied({ children }: { children: ReactNode }) {
  return (
    <div className="account-prompt">
      <p>{children}</p>
      <div className="actions">
        <Link className="site-button" href="/account/">
          Back to your account
        </Link>
      </div>
    </div>
  );
}

/**
 * Renders the console only once the server has said, through `/api/me`, that
 * this browser session belongs to an administrator. Nothing under
 * `/api/admin/` is requested before that, and nothing is kept afterwards.
 */
export function RequireAdmin({
  returnPath,
  signedOut = "Sign in with an administrator account to use the console.",
  denied = "This page requires an administrator account.",
  children,
}: {
  returnPath: string;
  signedOut?: ReactNode;
  denied?: ReactNode;
  children: (profile: Profile) => ReactNode;
}) {
  const account = useAccount();
  switch (account.status) {
    case "loading":
      return <Loading>Checking your access…</Loading>;
    case "signed-out":
      return <AdminSignIn returnPath={returnPath}>{signedOut}</AdminSignIn>;
    case "unavailable":
      return <ServiceUnavailable />;
    case "error":
      return <ServiceError onRetry={() => void refreshAccount()} />;
    case "signed-in":
      if (account.profile.role !== "admin")
        return <AdminDenied>{denied}</AdminDenied>;
      // Keyed by account, so a different sign-in never sees earlier data.
      return <div key={account.profile.id}>{children(account.profile)}</div>;
  }
}
