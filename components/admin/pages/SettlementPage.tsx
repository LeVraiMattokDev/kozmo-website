"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { isApiError, type Profile } from "../../../lib/account/api";
import { formatDateTime, isoTime } from "../../../lib/account/format";
import {
  adminApi,
  type Limits,
  type Rate,
  type RateChange,
  type Reservation,
} from "../../../lib/admin/api";
import {
  formatExact,
  formatUsd,
  reservationStateLabel,
} from "../../../lib/admin/format";
import { claimOutcomeUnknown } from "../../../lib/account/promoClaim";
import {
  finishPending,
  pendingKey,
  requestDigest,
  tabStorage,
} from "../../../lib/admin/requestKeys";
import {
  checkLimits,
  checkRate,
  checkResolution,
  type Errors,
  type ResolveForm,
} from "../../../lib/admin/validation";
import { useApiData } from "../../account/useApiData";
import {
  Field,
  FormError,
  FormStatus,
  SubmitButton,
  focusFirstInvalid,
} from "../../account/Form";
import { AdminPage, RequireAdmin } from "../AdminLayout";
import { Dialog, Id, LoadState, MoreButton, useAction, usePaged } from "../ui";

const loadRate = (signal: AbortSignal) => adminApi.rate(signal);
const loadLimits = (signal: AbortSignal) => adminApi.limits(signal);

function RateHistory() {
  const load = useCallback(
    async (before: number | null, signal?: AbortSignal) => {
      const page = await adminApi.rateHistory(before, signal);
      return { items: page.changes, next: page.next_before };
    },
    [],
  );
  const history = usePaged<RateChange, number>(load);
  return (
    <div>
      <h3 className="admin-subheading" id="rate-history-title">
        Earlier rates
      </h3>
      <LoadState
        state={history.state}
        onRetry={history.reload}
        loading="Loading rate changes…"
      >
        {(data) =>
          data.items.length ? (
            <>
              <div
                className="table-scroll"
                role="region"
                aria-label="Earlier rates, table"
                tabIndex={0}
              >
                <table className="data-table">
                  <caption className="sr-only">
                    Changes to the credit conversion, newest first
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Changed</th>
                      <th scope="col" className="number">
                        From
                      </th>
                      <th scope="col" className="number">
                        To
                      </th>
                      <th scope="col">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((change) => (
                      <tr key={change.id}>
                        <th scope="row">
                          <time dateTime={isoTime(change.created_at)}>
                            {formatDateTime(change.created_at)}
                          </time>
                        </th>
                        <td className="number">
                          {formatExact(change.previous_credits_per_usd)}
                        </td>
                        <td className="number">
                          {formatExact(change.credits_per_usd)}
                        </td>
                        <td className="admin-wrap">{change.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {history.moreError && <FormError>{history.moreError}</FormError>}
              {data.next !== null && (
                <MoreButton
                  label="Show older changes"
                  pending={history.more}
                  onClick={history.loadMore}
                />
              )}
            </>
          ) : (
            <p>The default rate has never been changed.</p>
          )
        }
      </LoadState>
    </div>
  );
}

function RateForm({
  profile,
  rate,
  onChanged,
  onStale,
}: {
  profile: Profile;
  rate: Rate;
  onChanged: (rate: Rate) => void;
  onStale: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Errors<"rate" | "reason">>({});
  const [review, setReview] = useState<{
    credits_per_usd: number;
    reason: string;
  } | null>(null);
  const action = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    action.reset();
    const checked = checkRate(value, reason);
    if (!checked.ok) {
      setErrors(checked.errors);
      requestAnimationFrame(() => focusFirstInvalid(form.current));
      return;
    }
    setErrors({});
    setReview(checked.value);
  }

  async function confirm() {
    if (!review) return;
    const change = {
      ...review,
      expected_credits_per_usd: rate.credits_per_usd,
    };
    const storage = tabStorage();
    const request = { digest: "" };
    const outcome = await action.run(async () => {
      request.digest = await requestDigest([profile.id, "rate", change]);
      return adminApi.updateRate(change, pendingKey(request.digest, storage));
    });
    if (request.digest && (outcome.ok || !claimOutcomeUnknown(outcome.error)))
      finishPending(request.digest, storage);
    setReview(null);
    if (outcome.ok) {
      setValue("");
      setReason("");
      action.setStatus(
        `Conversion changed to ${formatExact(outcome.result.credits_per_usd)} credits per US dollar.`,
      );
      onChanged(outcome.result);
    } else if (
      isApiError(outcome.error) &&
      outcome.error.code === "rate_changed"
    ) {
      onStale();
    }
  }

  return (
    <>
      <form
        ref={form}
        className="form-stack"
        onSubmit={submit}
        noValidate
        aria-busy={action.pending || undefined}
      >
        {action.failure && <FormError>{action.failure}</FormError>}
        <FormStatus>{action.status}</FormStatus>
        <div className="form-row">
          <Field
            label="New credits per US dollar"
            name="credits-per-usd"
            inputMode="numeric"
            autoComplete="off"
            value={value}
            error={errors.rate}
            hint="A whole number from 1 to 1,000,000,000."
            onChange={(event) => setValue(event.target.value)}
          />
        </div>
        <Field
          label="Reason"
          name="rate-reason"
          autoComplete="off"
          maxLength={600}
          value={reason}
          error={errors.reason}
          hint="Kept with the change, for example the price change it follows."
          onChange={(event) => setReason(event.target.value)}
        />
        <div className="actions">
          <SubmitButton
            pending={action.pending}
            label="Review change"
            pendingLabel="Changing…"
            variant="secondary"
          />
        </div>
      </form>
      <Dialog
        open={review !== null}
        title="Change the credit conversion?"
        onClose={() => setReview(null)}
      >
        {review && (
          <>
            <p>
              From {formatExact(rate.credits_per_usd)} to{" "}
              <strong>{formatExact(review.credits_per_usd)}</strong> credits per
              US dollar. It applies to provider routing limits and to the
              settlement of new requests charged at provider cost. Requests
              already admitted keep their rate.
            </p>
            <p className="admin-wrap">Reason: {review.reason}</p>
            <div className="actions">
              <button
                type="button"
                className="site-button primary"
                onClick={confirm}
                aria-disabled={action.pending || undefined}
              >
                {action.pending && (
                  <span className="spinner" aria-hidden="true" />
                )}
                {action.pending ? "Changing…" : "Change conversion"}
              </button>
              <button
                type="button"
                className="site-button"
                onClick={() => setReview(null)}
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}

function Conversion({ profile }: { profile: Profile }) {
  const rate = useApiData(loadRate);
  const [version, setVersion] = useState(0);
  return (
    <section className="account-section" aria-labelledby="rate-title">
      <h2 id="rate-title">Credit conversion</h2>
      <p>
        How many credits one US dollar of OpenRouter cost is worth, for models
        charged at provider cost. Change model rates and request fees in Models.
      </p>
      <LoadState
        state={rate.state}
        onRetry={rate.reload}
        loading="Loading the rate…"
      >
        {(data) => (
          <>
            <dl className="stat-list">
              <div>
                <dt>Credits per US dollar</dt>
                <dd>{formatExact(data.credits_per_usd)}</dd>
              </div>
            </dl>
            <p className="section-note">
              {data.updated_at === null ? (
                "The default rate. It has never been changed."
              ) : (
                <>
                  Changed{" "}
                  <time dateTime={isoTime(data.updated_at)}>
                    {formatDateTime(data.updated_at)}
                  </time>
                  {data.updated_by === profile.id ? " by you." : "."}
                </>
              )}
            </p>
            <RateForm
              profile={profile}
              rate={data}
              onChanged={(next) => {
                rate.replace(next);
                setVersion((value) => value + 1);
              }}
              onStale={rate.reload}
            />
            <RateHistory key={version} />
          </>
        )}
      </LoadState>
    </section>
  );
}

function LimitsForm({
  limits,
  onSaved,
}: {
  limits: Limits;
  onSaved: (limits: Limits) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [daily, setDaily] = useState(String(limits.daily));
  const [concurrent, setConcurrent] = useState(String(limits.concurrent));
  const [errors, setErrors] = useState<Errors<"daily" | "concurrent">>({});
  const action = useAction();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action.pending) return;
    action.reset();
    const checked = checkLimits(daily, concurrent);
    if (!checked.ok) {
      setErrors(checked.errors);
      requestAnimationFrame(() => focusFirstInvalid(form.current));
      return;
    }
    setErrors({});
    const outcome = await action.run(
      () =>
        adminApi.updateLimits({ revision: limits.revision, ...checked.value }),
      (saved) =>
        saved.daily === 0
          ? "Quotas saved. New paid requests are paused."
          : "Quotas saved.",
    );
    if (outcome.ok) onSaved(outcome.result);
  }

  return (
    <form
      ref={form}
      className="form-stack"
      onSubmit={submit}
      noValidate
      aria-busy={action.pending || undefined}
    >
      {action.failure && <FormError>{action.failure}</FormError>}
      <FormStatus>{action.status}</FormStatus>
      <div className="form-row">
        <Field
          label="Requests per account per day"
          name="daily"
          inputMode="numeric"
          autoComplete="off"
          value={daily}
          error={errors.daily}
          hint="0 to 10,000. 0 pauses new paid requests for everyone."
          onChange={(event) => setDaily(event.target.value)}
        />
        <Field
          label="Open requests per account"
          name="concurrent"
          inputMode="numeric"
          autoComplete="off"
          value={concurrent}
          error={errors.concurrent}
          hint="1 to 32, counting holds with an unknown outcome."
          onChange={(event) => setConcurrent(event.target.value)}
        />
      </div>
      <div className="actions">
        <SubmitButton
          pending={action.pending}
          label="Save quotas"
          pendingLabel="Saving…"
          variant="secondary"
        />
      </div>
    </form>
  );
}

function Quotas() {
  const limits = useApiData(loadLimits);
  return (
    <section className="account-section" aria-labelledby="limits-title">
      <h2 id="limits-title">Chat quotas</h2>
      <p>Limits for each account. The daily count resets at midnight UTC.</p>
      <LoadState
        state={limits.state}
        onRetry={limits.reload}
        loading="Loading quotas…"
      >
        {(data) => (
          <LimitsForm
            key={data.revision}
            limits={data}
            onSaved={limits.replace}
          />
        )}
      </LoadState>
    </section>
  );
}

const EMPTY_RESOLUTION: ResolveForm = {
  charged: "",
  reason: "",
  cost: "",
  confirmAbandoned: false,
};

function ResolveDialog({
  hold,
  onClose,
  onResolved,
}: {
  hold: Reservation | null;
  onClose: () => void;
  onResolved: (id: string, message: string) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<ResolveForm>(EMPTY_RESOLUTION);
  const [errors, setErrors] = useState<
    Errors<"charged" | "reason" | "cost" | "confirmAbandoned">
  >({});
  const action = useAction();
  const pending = hold?.state === "pending";

  function close() {
    setValues(EMPTY_RESOLUTION);
    setErrors({});
    action.reset();
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hold || action.pending) return;
    const checked = checkResolution(values, {
      reserved: hold.reserved,
      pending,
    });
    if (!checked.ok) {
      setErrors(checked.errors);
      requestAnimationFrame(() => focusFirstInvalid(form.current));
      return;
    }
    setErrors({});
    // The service replays the same administrator, amount, reason and cost
    // without a second credit movement, so a retry here is safe.
    const outcome = await action.run(() =>
      adminApi.resolveReservation(hold.id, checked.value),
    );
    if (outcome.ok) {
      setValues(EMPTY_RESOLUTION);
      onResolved(
        hold.id,
        outcome.result.charged === 0
          ? `Hold ${hold.id} released. Nothing was charged.`
          : `Hold ${hold.id} resolved with a charge of ${formatExact(outcome.result.charged)} credits.`,
      );
    }
  }

  const set = (key: keyof ResolveForm) => (value: string | boolean) =>
    setValues((current) => ({ ...current, [key]: value }));

  return (
    <Dialog open={hold !== null} title="Resolve this hold?" onClose={close}>
      {hold && (
        <form
          ref={form}
          className="form-stack"
          onSubmit={submit}
          noValidate
          aria-busy={action.pending || undefined}
        >
          <dl className="detail-list compact">
            <div>
              <dt>Hold</dt>
              <dd>
                <Id>{hold.id}</Id>
              </dd>
            </div>
            <div>
              <dt>Account</dt>
              <dd>
                {hold.user_id ? <Id>{hold.user_id}</Id> : "Deleted account"}
              </dd>
            </div>
            <div>
              <dt>Model</dt>
              <dd>
                <Id>{hold.model}</Id>
              </dd>
            </div>
            <div>
              <dt>Held</dt>
              <dd>{formatExact(hold.reserved)} credits</dd>
            </div>
            <div>
              <dt>State</dt>
              <dd>
                {reservationStateLabel(hold.state)}
                {hold.failure ? `, ${hold.failure}` : ""}
                {hold.provider_status !== null
                  ? `, provider status ${hold.provider_status}`
                  : ""}
              </dd>
            </div>
            <div>
              <dt>OpenRouter generation</dt>
              <dd>
                {hold.provider_id ? (
                  <Id>{hold.provider_id}</Id>
                ) : (
                  "None recorded"
                )}
              </dd>
            </div>
            <div>
              <dt>Reported cost</dt>
              <dd>{formatUsd(hold.provider_cost_usd)}</dd>
            </div>
            <div>
              <dt>Tokens reported</dt>
              <dd>
                {hold.prompt_tokens === null || hold.completion_tokens === null
                  ? "None"
                  : `${formatExact(hold.prompt_tokens)} in, ${formatExact(hold.completion_tokens)} out`}
              </dd>
            </div>
          </dl>
          <p>
            Look the generation up in OpenRouter first. Charging 0 returns all
            held credits to the account. The service refuses a charge above what
            the evidence supports for this model&apos;s billing method.
          </p>
          {action.failure && <FormError>{action.failure}</FormError>}
          <Field
            label="Credits to charge"
            name="charged"
            inputMode="numeric"
            autoComplete="off"
            value={values.charged}
            error={errors.charged}
            hint={`0 to ${formatExact(hold.reserved)}.`}
            onChange={(event) => set("charged")(event.target.value)}
          />
          {hold.billing_basis === "provider_cost" && (
            <Field
              label="Verified cost in US dollars (optional)"
              name="cost"
              inputMode="decimal"
              autoComplete="off"
              value={values.cost}
              error={errors.cost}
              hint="From OpenRouter's record, such as 0.0042."
              onChange={(event) => set("cost")(event.target.value)}
            />
          )}
          <Field
            label="Evidence"
            name="reason"
            autoComplete="off"
            maxLength={600}
            value={values.reason}
            error={errors.reason}
            hint="What you checked, kept with the resolution."
            onChange={(event) => set("reason")(event.target.value)}
          />
          {pending && (
            <div className="field">
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={values.confirmAbandoned}
                  aria-invalid={errors.confirmAbandoned ? true : undefined}
                  onChange={(event) =>
                    set("confirmAbandoned")(event.target.checked)
                  }
                />
                The original request can no longer send or finish
              </label>
              {errors.confirmAbandoned && (
                <p className="field-error">{errors.confirmAbandoned}</p>
              )}
            </div>
          )}
          <div className="actions">
            <SubmitButton
              pending={action.pending}
              label="Resolve hold"
              pendingLabel="Resolving…"
              variant="danger"
            />
            <button type="button" className="site-button" onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function Holds() {
  const load = useCallback(
    async (before: number | null, signal?: AbortSignal) => {
      const page = await adminApi.reservations(before, signal);
      return { items: page.reservations, next: page.next_before };
    },
    [],
  );
  const holds = usePaged<Reservation, number>(load);
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [status, setStatus] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  return (
    <section className="account-section" aria-labelledby="holds-title">
      <h2 id="holds-title" ref={heading} tabIndex={-1}>
        Unresolved holds
      </h2>
      <p>
        Requests that are still pending or whose outcome is unknown. Their
        credits stay held until you resolve them.
      </p>
      <FormStatus>{status}</FormStatus>
      <LoadState
        state={holds.state}
        onRetry={holds.reload}
        loading="Loading holds…"
      >
        {(data) =>
          data.items.length ? (
            <>
              <div
                className="table-scroll"
                role="region"
                aria-label="Unresolved holds, table"
                tabIndex={0}
              >
                <table className="data-table">
                  <caption className="sr-only">
                    Pending and unknown holds, newest first
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Hold</th>
                      <th scope="col">Model</th>
                      <th scope="col" className="number">
                        Held
                      </th>
                      <th scope="col">State</th>
                      <th scope="col">Started</th>
                      <th scope="col">
                        <span className="sr-only">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((hold) => (
                      <tr key={hold.id}>
                        <th scope="row">
                          <Id>{hold.id}</Id>
                        </th>
                        <td>
                          <Id>{hold.model}</Id>
                        </td>
                        <td className="number">{formatExact(hold.reserved)}</td>
                        <td>{reservationStateLabel(hold.state)}</td>
                        <td>
                          <time dateTime={isoTime(hold.created_at)}>
                            {formatDateTime(hold.created_at)}
                          </time>
                        </td>
                        <td className="action">
                          <button
                            type="button"
                            className="site-button compact"
                            onClick={() => {
                              setStatus("");
                              setSelected(hold);
                            }}
                          >
                            Resolve
                            <span className="sr-only">{` hold ${hold.id}`}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {holds.moreError && <FormError>{holds.moreError}</FormError>}
              {data.next !== null && (
                <MoreButton
                  label="Show older holds"
                  pending={holds.more}
                  onClick={holds.loadMore}
                />
              )}
            </>
          ) : (
            <p>No holds need a decision.</p>
          )
        }
      </LoadState>
      <ResolveDialog
        hold={selected}
        onClose={() => setSelected(null)}
        onResolved={(id, message) => {
          setSelected(null);
          holds.update((items) => items.filter((item) => item.id !== id));
          setStatus(message);
          heading.current?.focus();
        }}
      />
    </section>
  );
}

export function SettlementPage() {
  return (
    <AdminPage
      title="Settlement."
      lead="The credit conversion, per-account quotas and holds that need a decision."
    >
      <RequireAdmin returnPath="/admin/settlement/">
        {(profile) => (
          <>
            <Conversion profile={profile} />
            <Quotas />
            <Holds />
          </>
        )}
      </RequireAdmin>
    </AdminPage>
  );
}
