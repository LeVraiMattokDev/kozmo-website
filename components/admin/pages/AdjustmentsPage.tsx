"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { Profile } from "../../../lib/account/api";
import { claimOutcomeUnknown } from "../../../lib/account/promoClaim";
import { formatDateTime, isoTime } from "../../../lib/account/format";
import {
  adminApi,
  UUID_PATTERN,
  type Adjustment,
} from "../../../lib/admin/api";
import { formatExact, formatSignedExact } from "../../../lib/admin/format";
import {
  finishPending,
  pendingKey,
  requestDigest,
  StorageBlockedError,
  tabStorage,
} from "../../../lib/admin/requestKeys";
import {
  checkAdjustment,
  readInteger,
  MAX_CREDITS,
  type AdjustmentField,
  type AdjustmentForm,
  type Errors,
} from "../../../lib/admin/validation";
import {
  Field,
  FormError,
  FormStatus,
  SubmitButton,
  focusFirstInvalid,
} from "../../account/Form";
import { AdminPage, RequireAdmin } from "../AdminLayout";
import { Id, LoadState, MoreButton, useAction, usePaged } from "../ui";

const EMPTY: AdjustmentForm = { userId: "", amount: "", reason: "" };

function preview(form: AdjustmentForm): string {
  const amount = readInteger(form.amount, {
    min: -MAX_CREDITS,
    max: MAX_CREDITS,
    signed: true,
  });
  const account = form.userId.trim().toLowerCase();
  if (amount === null || amount === 0 || !UUID_PATTERN.test(account))
    return "Enter an account ID and a number of credits to see what this does.";
  return amount > 0
    ? `Applying adds ${formatExact(amount)} credits to account ${account}.`
    : `Applying removes ${formatExact(-amount)} spendable credits from account ${account}.`;
}

function AdjustForm({
  profile,
  onRecorded,
}: {
  profile: Profile;
  onRecorded: (adjustment: Adjustment) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<AdjustmentForm>(EMPTY);
  const [errors, setErrors] = useState<Errors<AdjustmentField>>({});
  const action = useAction();

  useEffect(() => {
    // Users links here with ?account=<id>; only a UUID is accepted.
    const account = new URLSearchParams(window.location.search).get("account");
    if (account && UUID_PATTERN.test(account))
      setForm((current) => ({ ...current, userId: account }));
  }, []);

  const set = (key: AdjustmentField) => (value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action.pending) return;
    const checked = checkAdjustment(form);
    if (!checked.ok) {
      action.reset();
      setErrors(checked.errors);
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    setErrors({});
    const storage = tabStorage();
    const request = { digest: "" };
    const outcome = await action.run(async () => {
      if (!storage) throw new StorageBlockedError();
      request.digest = await requestDigest([
        profile.id,
        "adjustment",
        checked.value,
      ]);
      // The same adjustment reuses its key until the service answers, so a
      // retry after a lost reply returns the original ledger entry.
      return adminApi.adjust(
        checked.value,
        pendingKey(request.digest, storage),
      );
    });
    if (request.digest && (outcome.ok || !claimOutcomeUnknown(outcome.error)))
      finishPending(request.digest, storage);
    if (outcome.ok) {
      const { adjustment } = outcome.result;
      setForm(EMPTY);
      action.setStatus(
        `Adjustment recorded. The account has ${formatExact(adjustment.balance)} spendable credits.`,
      );
      onRecorded(adjustment);
    }
  }

  return (
    <form
      ref={formRef}
      className="form-stack"
      onSubmit={submit}
      noValidate
      aria-busy={action.pending || undefined}
    >
      {action.failure && <FormError>{action.failure}</FormError>}
      <FormStatus>{action.status}</FormStatus>
      <Field
        label="Account ID"
        name="account-id"
        autoComplete="off"
        spellCheck={false}
        autoCapitalize="none"
        maxLength={60}
        value={form.userId}
        error={errors.userId}
        hint="The UUID from Users."
        onChange={(event) => set("userId")(event.target.value)}
      />
      <Field
        label="Credit adjustment"
        name="amount"
        inputMode="numeric"
        autoComplete="off"
        value={form.amount}
        error={errors.amount}
        hint="A whole number. Use a minus sign to remove spendable credits."
        onChange={(event) => set("amount")(event.target.value)}
      />
      <Field
        label="Reason"
        name="reason"
        autoComplete="off"
        maxLength={600}
        value={form.reason}
        error={errors.reason}
        hint="Kept in the ledger with your account. Up to 500 characters."
        onChange={(event) => set("reason")(event.target.value)}
      />
      <p className="admin-preview" aria-live="polite">
        {preview(form)}
      </p>
      <div className="actions">
        <SubmitButton
          pending={action.pending}
          label="Apply adjustment"
          pendingLabel="Applying…"
        />
      </div>
    </form>
  );
}

function History({ profile }: { profile: Profile }) {
  const load = useCallback(
    async (before: number | null, signal?: AbortSignal) => {
      const page = await adminApi.adjustments(before, signal);
      return { items: page.adjustments, next: page.next_before };
    },
    [],
  );
  const list = usePaged<Adjustment, number>(load);
  return (
    <section className="account-section" aria-labelledby="adjustments-title">
      <h2 id="adjustments-title">Recent adjustments</h2>
      <LoadState
        state={list.state}
        onRetry={list.reload}
        loading="Loading adjustments…"
      >
        {(data) =>
          data.items.length ? (
            <>
              <div
                className="table-scroll"
                role="region"
                aria-label="Recent adjustments, table"
                tabIndex={0}
              >
                <table className="data-table">
                  <caption className="sr-only">
                    Wallet adjustments, newest first
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Recorded</th>
                      <th scope="col">Account</th>
                      <th scope="col" className="number">
                        Credits
                      </th>
                      <th scope="col" className="number">
                        Balance after
                      </th>
                      <th scope="col">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => (
                      <tr key={item.id}>
                        <th scope="row">
                          <time dateTime={isoTime(item.created_at)}>
                            {formatDateTime(item.created_at)}
                          </time>
                          <span className="cell-note">
                            {item.actor_id === null
                              ? "Administrator removed"
                              : item.actor_id === profile.id
                                ? "By you"
                                : "By another administrator"}
                          </span>
                        </th>
                        <td>
                          {item.user_id ? (
                            <Id>{item.user_id}</Id>
                          ) : (
                            "Deleted account"
                          )}
                        </td>
                        <td className="number">
                          {formatSignedExact(item.amount)}
                        </td>
                        <td className="number">{formatExact(item.balance)}</td>
                        <td className="admin-wrap">
                          {item.reason ?? "Removed with the account"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {list.moreError && <FormError>{list.moreError}</FormError>}
              {data.next !== null && (
                <MoreButton
                  label="Show older adjustments"
                  pending={list.more}
                  onClick={list.loadMore}
                />
              )}
            </>
          ) : (
            <p>No adjustments yet.</p>
          )
        }
      </LoadState>
    </section>
  );
}

function Adjustments({ profile }: { profile: Profile }) {
  const [version, setVersion] = useState(0);
  return (
    <>
      <section className="account-section" aria-labelledby="adjust-title">
        <h2 id="adjust-title">Adjust a wallet</h2>
        <p>
          Adds or removes spendable credits on one account, for refunds,
          corrections or support. A removal cannot take held credits or go below
          zero.
        </p>
        <AdjustForm
          profile={profile}
          onRecorded={() => setVersion((value) => value + 1)}
        />
      </section>
      <History key={version} profile={profile} />
    </>
  );
}

export function AdjustmentsPage() {
  return (
    <AdminPage
      title="Adjustments."
      lead="Credit corrections on single accounts, each with a reason."
    >
      <RequireAdmin returnPath="/admin/adjustments/">
        {(profile) => <Adjustments profile={profile} />}
      </RequireAdmin>
    </AdminPage>
  );
}
