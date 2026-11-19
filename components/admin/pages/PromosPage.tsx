"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { isApiError } from "../../../lib/account/api";
import {
  formatDate,
  formatDateTime,
  formatCount,
  isoTime,
} from "../../../lib/account/format";
import { adminApi, type Promo } from "../../../lib/admin/api";
import {
  checkPromo,
  randomPromoCode,
  type Errors,
  type PromoField,
  type PromoForm,
} from "../../../lib/admin/validation";
import {
  Field,
  FormError,
  FormStatus,
  SubmitButton,
  focusFirstInvalid,
} from "../../account/Form";
import { useApiData } from "../../account/useApiData";
import { AdminPage, RequireAdmin } from "../AdminLayout";
import { Id, LoadState, useAction } from "../ui";

const loadPromos = (signal: AbortSignal) => adminApi.promos(signal);

const EMPTY: PromoForm = {
  credits: "",
  maxRedemptions: "1",
  perAccount: "1",
  code: "",
  expires: "",
  eligible: "",
};

/** The most a promo can grant, computed exactly. */
function totalGrant(credits: string, redemptions: string): string | null {
  if (!/^[0-9]{1,13}$/.test(credits.trim())) return null;
  if (!/^[0-9]{1,7}$/.test(redemptions.trim() || "1")) return null;
  const total = BigInt(credits.trim()) * BigInt(redemptions.trim() || "1");
  return total > BigInt(0) ? total.toLocaleString("en-US") : null;
}

function CreatePromo({ onCreated }: { onCreated: () => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const eligibleId = useId();
  const [form, setForm] = useState<PromoForm>(EMPTY);
  const [errors, setErrors] = useState<Errors<PromoField>>({});
  const [created, setCreated] = useState<{ code: string; promo: Promo } | null>(
    null,
  );
  // A generated code that an earlier attempt created before its reply was
  // lost: the service only says it exists, so it is shown from here.
  const [recovered, setRecovered] = useState<string | null>(null);
  // A code made here for promos without a custom one, kept until the
  // service confirms, so a retry after a lost reply cannot make a second
  // promo: the service refuses a code that already exists.
  const generated = useRef<string | null>(null);
  const action = useAction();

  const set = (key: PromoField) => (value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action.pending) return;
    setCreated(null);
    setRecovered(null);
    const checked = checkPromo(form, Math.floor(Date.now() / 1000));
    if (!checked.ok) {
      setErrors(checked.errors);
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    setErrors({});
    let code = checked.value.code;
    if (code === null) {
      generated.current ??= randomPromoCode();
      code = generated.current;
    }
    const outcome = await action.run(() =>
      adminApi.createPromo({ ...checked.value, code }),
    );
    if (outcome.ok) {
      generated.current = null;
      setForm(EMPTY);
      setCreated(outcome.result);
      onCreated();
    } else if (
      checked.value.code === null &&
      isApiError(outcome.error) &&
      outcome.error.code === "promo_exists"
    ) {
      // Only an earlier attempt from this form can have made this random
      // code, so the promo is the one whose reply was lost.
      generated.current = null;
      action.setFailure(null);
      setForm(EMPTY);
      setRecovered(code);
      onCreated();
    } else if (
      isApiError(outcome.error) &&
      (outcome.error.code === "network" ||
        outcome.error.code === "promo_exists")
    ) {
      // The promo may exist even though its reply was lost.
      onCreated();
    }
  }

  const total = totalGrant(form.credits, form.maxRedemptions);

  return (
    <form
      ref={formRef}
      className="form-stack"
      onSubmit={submit}
      noValidate
      aria-busy={action.pending || undefined}
    >
      {action.failure && <FormError>{action.failure}</FormError>}
      <FormStatus>
        {(created || recovered) && (
          <>
            {created && (
              <>
                Created promo code{" "}
                <code className="admin-code">{created.code}</code>. Copy it now:
                the service keeps only a fingerprint and cannot show it again.
              </>
            )}
            {!created && recovered && (
              <>
                Your earlier attempt created promo code{" "}
                <code className="admin-code">{recovered}</code> before its reply
                was lost. Copy it now, and check its credits and limits in the
                list below: they are the ones from that attempt.
              </>
            )}
          </>
        )}
      </FormStatus>
      <div className="form-row">
        <Field
          label="Credits per redemption"
          name="credits"
          inputMode="numeric"
          autoComplete="off"
          value={form.credits}
          error={errors.credits}
          onChange={(event) => set("credits")(event.target.value)}
        />
        <Field
          label="Total redemption limit"
          name="max-redemptions"
          inputMode="numeric"
          autoComplete="off"
          value={form.maxRedemptions}
          error={errors.maxRedemptions}
          hint="Across all accounts, 1 to 1,000,000."
          onChange={(event) => set("maxRedemptions")(event.target.value)}
        />
      </div>
      <div className="form-row">
        <Field
          label="Redemptions per account"
          name="per-account"
          inputMode="numeric"
          autoComplete="off"
          value={form.perAccount}
          error={errors.perAccount}
          hint="Up to the total limit."
          onChange={(event) => set("perAccount")(event.target.value)}
        />
        <Field
          label="Expires (optional)"
          name="expires"
          type="datetime-local"
          value={form.expires}
          error={errors.expires}
          hint="In your time zone. Empty means it never expires."
          onChange={(event) => set("expires")(event.target.value)}
        />
      </div>
      <Field
        label="Custom code (optional)"
        name="code"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={80}
        value={form.code}
        error={errors.code}
        hint="Letters, digits, - and _. Empty makes a random code."
        onChange={(event) => set("code")(event.target.value)}
      />
      <div className="field">
        <label htmlFor={eligibleId}>Limit to account IDs (optional)</label>
        <textarea
          id={eligibleId}
          name="eligible"
          rows={3}
          spellCheck={false}
          autoComplete="off"
          value={form.eligible}
          aria-invalid={errors.eligible ? true : undefined}
          aria-describedby={`${eligibleId}-hint${errors.eligible ? ` ${eligibleId}-error` : ""}`}
          onChange={(event) => set("eligible")(event.target.value)}
        />
        {errors.eligible && (
          <p className="field-error" id={`${eligibleId}-error`}>
            {errors.eligible}
          </p>
        )}
        <p className="field-hint" id={`${eligibleId}-hint`}>
          One per line, from Users. Empty lets any account redeem it. This
          cannot be changed later.
        </p>
      </div>
      <p className="section-note" aria-live="polite">
        {total ? `This code can add up to ${total} credits in total.` : " "}
      </p>
      <div className="actions">
        <SubmitButton
          pending={action.pending}
          label="Create promo"
          pendingLabel="Creating…"
        />
      </div>
    </form>
  );
}

function eligibility(promo: Promo) {
  if (promo.eligible_user_ids === null) return "Any account";
  const count = promo.eligible_user_ids.length;
  return count === 1 ? "1 account" : `${formatCount(count)} accounts`;
}

function PromoList() {
  const promos = useApiData(loadPromos);
  const action = useAction();
  const [busy, setBusy] = useState<string | null>(null);

  async function toggle(promo: Promo) {
    if (busy) return;
    setBusy(promo.id);
    const outcome = await action.run(
      () => adminApi.setPromoActive(promo.id, !promo.active),
      ({ promo: saved }) =>
        `Promo ${saved.id} ${saved.active ? "enabled" : "disabled"}.`,
    );
    setBusy(null);
    if (outcome.ok && promos.state.status === "ready")
      promos.replace({
        promos: promos.state.data.promos.map((item) =>
          item.id === promo.id ? outcome.result.promo : item,
        ),
      });
  }

  return (
    <section className="account-section" aria-labelledby="promos-title">
      <h2 id="promos-title">Promo codes</h2>
      <p>
        Codes are not listed: the service stores only a fingerprint of each.
        Disabling a code stops new redemptions; credits already added stay.
      </p>
      {action.failure && <FormError>{action.failure}</FormError>}
      <FormStatus>{action.status}</FormStatus>
      <LoadState
        state={promos.state}
        onRetry={promos.reload}
        loading="Loading promo codes…"
      >
        {(data) =>
          data.promos.length ? (
            <div
              className="table-scroll"
              role="region"
              aria-label="Promo codes, table"
              tabIndex={0}
            >
              <table className="data-table">
                <caption className="sr-only">Promo codes, newest first</caption>
                <thead>
                  <tr>
                    <th scope="col">Promo</th>
                    <th scope="col" className="number">
                      Credits
                    </th>
                    <th scope="col" className="number">
                      Redeemed
                    </th>
                    <th scope="col">Limits</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.promos.map((promo) => (
                    <tr key={promo.id}>
                      <th scope="row">
                        <Id>{promo.id}</Id>
                        <span className="cell-note">
                          Created{" "}
                          <time dateTime={isoTime(promo.created_at)}>
                            {formatDate(promo.created_at)}
                          </time>
                        </span>
                      </th>
                      <td className="number">{formatCount(promo.credits)}</td>
                      <td className="number">
                        {formatCount(promo.redemptions)} of{" "}
                        {formatCount(promo.max_redemptions)}
                      </td>
                      <td>
                        {formatCount(promo.max_redemptions_per_account)} per
                        account
                        <span className="cell-note">{eligibility(promo)}</span>
                        <span className="cell-note">
                          {promo.expires_at === null ? (
                            "Never expires"
                          ) : (
                            <>
                              Expires{" "}
                              <time dateTime={isoTime(promo.expires_at)}>
                                {formatDateTime(promo.expires_at)}
                              </time>
                            </>
                          )}
                        </span>
                      </td>
                      <td>
                        <span className={promo.active ? "tag" : "tag muted"}>
                          {promo.active ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="action">
                        <button
                          type="button"
                          className="site-button compact"
                          onClick={() => toggle(promo)}
                          aria-disabled={busy !== null || undefined}
                        >
                          {busy === promo.id && (
                            <span className="spinner" aria-hidden="true" />
                          )}
                          {promo.active ? "Disable" : "Enable"}
                          <span className="sr-only">{` promo ${promo.id}`}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No promo codes yet.</p>
          )
        }
      </LoadState>
    </section>
  );
}

function Promos() {
  const [version, setVersion] = useState(0);
  return (
    <>
      <section className="account-section" aria-labelledby="create-title">
        <h2 id="create-title">Create a promo code</h2>
        <p>
          Members redeem codes in their wallet. Kozmo Cloud takes no card
          payments, so codes and adjustments are the only way to add credits.
        </p>
        <CreatePromo onCreated={() => setVersion((value) => value + 1)} />
      </section>
      {/* A new key loads the list again after a promo is created. */}
      <PromoList key={version} />
    </>
  );
}

export function PromosPage() {
  return (
    <AdminPage
      title="Promo codes."
      lead="Codes members redeem for credits, and their limits."
    >
      <RequireAdmin returnPath="/admin/promos/">
        {() => <Promos />}
      </RequireAdmin>
    </AdminPage>
  );
}
