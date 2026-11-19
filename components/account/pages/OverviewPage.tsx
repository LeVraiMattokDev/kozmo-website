"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { api, type Profile } from "../../../lib/account/api";
import { errorMessage } from "../../../lib/account/errors";
import { formatCredits } from "../../../lib/account/format";
import { AccountNav, AccountPage, RequireAccount } from "../AccountLayout";
import { FormError } from "../Form";
import { SignOutButton } from "../SignOutButton";
import { useApiData } from "../useApiData";

const loadWallet = (signal: AbortSignal) => api.wallet(null, signal);

function Overview({ profile }: { profile: Profile }) {
  const wallet = useApiData(loadWallet);
  return (
    <>
      <section className="account-section" aria-labelledby="profile-title">
        <h2 id="profile-title">{profile.name || profile.email}</h2>
        <dl className="detail-list">
          <div>
            <dt>Email</dt>
            <dd>{profile.email}</dd>
          </div>
          {profile.role === "admin" && (
            <div>
              <dt>Role</dt>
              <dd>Administrator</dd>
            </div>
          )}
          <div>
            <dt>Spendable credits</dt>
            <dd>
              {wallet.state.status === "ready"
                ? formatCredits(wallet.state.data.balance)
                : wallet.state.status === "loading"
                  ? "…"
                  : "Unavailable"}
            </dd>
          </div>
        </dl>
        {wallet.state.status === "failed" && (
          <FormError>{errorMessage(wallet.state.error, "wallet")}</FormError>
        )}
      </section>
      <section className="account-section" aria-labelledby="next-title">
        <h2 id="next-title">Your account</h2>
        <ul className="link-list">
          <li>
            <Link href="/account/wallet/">
              <span>Wallet</span>
              <small>Redeem a promo code and see every credit change.</small>
              <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link href="/account/sessions/">
              <span>Sessions</span>
              <small>
                Browsers and desktop apps signed in to this account.
              </small>
              <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link href="/komets/">
              <span>Komet look</span>
              <small>
                The avatar your desktops can load from your account.
              </small>
              <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link href="/pricing/">
              <span>Model prices</span>
              <small>Credit rates for the models Kozmo Cloud offers.</small>
              <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link href="/account/settings/">
              <span>Settings</span>
              <small>Your name, analytics, data export and deletion.</small>
              <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </section>
      <section className="account-section" aria-labelledby="sign-out-title">
        <h2 id="sign-out-title">Sign out</h2>
        <p>
          Signs out this browser only. Desktop apps stay signed in until you
          revoke them in <Link href="/account/sessions/">Sessions</Link>.
        </p>
        <SignOutButton />
      </section>
    </>
  );
}

export function OverviewPage() {
  return (
    <AccountPage
      title="Your account."
      lead="Credits, sign-ins and your Komet look for Kozmo Cloud."
      aside={<AccountNav />}
    >
      <RequireAccount returnPath="/account/">
        {(profile) => <Overview key={profile.id} profile={profile} />}
      </RequireAccount>
    </AccountPage>
  );
}
