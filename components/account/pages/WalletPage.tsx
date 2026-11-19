"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  api,
  isApiError,
  type Transaction,
  type Wallet,
} from "../../../lib/account/api";
import { errorMessage, isSignedOut } from "../../../lib/account/errors";
import {
  formatChange,
  formatCredits,
  formatDateTime,
  isoTime,
  plural,
  transactionLabel,
} from "../../../lib/account/format";
import {
  claimKey,
  claimOutcomeUnknown,
  finishClaim,
  promoDigest,
  sessionClaimStorage,
} from "../../../lib/account/promoClaim";
import { setSignedOut } from "../../../lib/account/session";
import { promoCodeError } from "../../../lib/account/validation";
import {
  AccountNav,
  AccountPage,
  Loading,
  RequireAccount,
} from "../AccountLayout";
import { Field, FormError, FormStatus, SubmitButton } from "../Form";
import { useApiData } from "../useApiData";

const loadWallet = (signal: AbortSignal) => api.wallet(null, signal);

function RedeemForm({ onRedeemed }: { onRedeemed: (balance: number) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const found = promoCodeError(code);
    setError(found);
    setFailure(null);
    setStatus("");
    if (found) {
      input.current?.focus();
      return;
    }
    setPending(true);
    const storage = sessionClaimStorage();
    try {
      const key = claimKey(await promoDigest(code), storage);
      const result = await api.redeem(code.trim(), key);
      finishClaim(storage);
      setCode("");
      setStatus(
        result.already_redeemed
          ? `This claim already added ${plural(result.credited, "credit", "credits")} to your wallet.`
          : `Added ${plural(result.credited, "credit", "credits")} to your wallet.`,
      );
      onRedeemed(result.balance);
    } catch (reason) {
      if (!claimOutcomeUnknown(reason)) finishClaim(storage);
      if (isSignedOut(reason)) setSignedOut();
      setFailure(errorMessage(reason, "redeem"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="form-stack"
      onSubmit={submit}
      noValidate
      aria-busy={pending || undefined}
    >
      {failure && <FormError>{failure}</FormError>}
      <FormStatus>{status}</FormStatus>
      <div className="inline-form">
        <Field
          label="Promo code"
          name="promo-code"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={80}
          inputRef={input}
          value={code}
          error={error}
          onChange={(event) => {
            setCode(event.target.value);
            if (error) setError(promoCodeError(event.target.value));
          }}
        />
        <SubmitButton
          pending={pending}
          label="Redeem code"
          pendingLabel="Redeeming…"
        />
      </div>
    </form>
  );
}

function History({
  wallet,
  onMore,
  loadingMore,
  moreError,
}: {
  wallet: Wallet;
  onMore: () => void;
  loadingMore: boolean;
  moreError: string | null;
}) {
  if (!wallet.transactions.length)
    return <p>No credit changes yet. Redeem a promo code to add credits.</p>;
  return (
    <>
      <div
        className="table-scroll"
        role="region"
        aria-label="History, table"
        tabIndex={0}
      >
        <table className="data-table">
          <caption className="sr-only">Credit changes, newest first</caption>
          <thead>
            <tr>
              <th scope="col">Change</th>
              <th scope="col">Date</th>
              <th scope="col" className="number">
                Credits
              </th>
              <th scope="col" className="number">
                Balance after
              </th>
            </tr>
          </thead>
          <tbody>
            {wallet.transactions.map((transaction: Transaction) => (
              <tr key={transaction.id}>
                <th scope="row">{transactionLabel(transaction)}</th>
                <td>
                  <time dateTime={isoTime(transaction.created_at)}>
                    {formatDateTime(transaction.created_at)}
                  </time>
                </td>
                <td className="number">{formatChange(transaction.amount)}</td>
                <td className="number">{formatCredits(transaction.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {moreError && <FormError>{moreError}</FormError>}
      {wallet.next_before !== null && (
        <div className="actions table-more">
          <button
            type="button"
            className="site-button"
            onClick={onMore}
            aria-disabled={loadingMore || undefined}
          >
            {loadingMore && <span className="spinner" aria-hidden="true" />}
            {loadingMore ? "Loading…" : "Show older changes"}
          </button>
        </div>
      )}
    </>
  );
}

function WalletContent() {
  const wallet = useApiData(loadWallet);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  if (wallet.state.status === "loading")
    return <Loading>Loading your wallet…</Loading>;
  if (wallet.state.status === "failed")
    return (
      <div className="account-prompt">
        <FormError>{errorMessage(wallet.state.error, "wallet")}</FormError>
        <button type="button" className="site-button" onClick={wallet.reload}>
          Try again
        </button>
      </div>
    );
  const data = wallet.state.data;

  async function more() {
    if (loadingMore || data.next_before === null) return;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await api.wallet(data.next_before);
      wallet.replace({
        ...page,
        balance: data.balance,
        reserved: data.reserved,
        transactions: [...data.transactions, ...page.transactions],
      });
    } catch (error) {
      if (isApiError(error) && isSignedOut(error)) setSignedOut();
      setMoreError(errorMessage(error, "wallet"));
    } finally {
      setLoadingMore(false);
    }
  }

  async function redeemed(balance: number) {
    wallet.replace({ ...data, balance });
    try {
      wallet.replace(await api.wallet(null));
    } catch {
      // The balance above is current; the list refreshes on the next visit.
    }
  }

  return (
    <>
      <section className="account-section" aria-labelledby="balance-title">
        <h2 id="balance-title">Credit balance</h2>
        <dl className="stat-list">
          <div>
            <dt>Spendable credits</dt>
            <dd>{formatCredits(data.balance)}</dd>
          </div>
          <div>
            <dt>Held credits</dt>
            <dd>{formatCredits(data.reserved)}</dd>
          </div>
        </dl>
        <p className="section-note">
          Credits are held while a paid message is answered, then the unused
          part returns. <Link href="/pricing/">See model prices</Link>.
        </p>
      </section>
      <section className="account-section" aria-labelledby="redeem-title">
        <h2 id="redeem-title">Redeem a promo code</h2>
        <p>
          Kozmo Cloud does not take card payments yet. Credits come from promo
          codes and from the service operator.
        </p>
        <RedeemForm onRedeemed={redeemed} />
      </section>
      <section className="account-section" aria-labelledby="history-title">
        <h2 id="history-title">History</h2>
        <History
          wallet={data}
          onMore={more}
          loadingMore={loadingMore}
          moreError={moreError}
        />
      </section>
    </>
  );
}

export function WalletPage() {
  return (
    <AccountPage
      title="Wallet."
      lead="Your Kozmo Cloud credits and every change to them."
      aside={<AccountNav />}
    >
      <RequireAccount returnPath="/account/wallet/">
        {(profile) => <WalletContent key={profile.id} />}
      </RequireAccount>
    </AccountPage>
  );
}
