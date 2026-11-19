"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  DEFAULT_KOMET_LOOK,
  KOMET_ACCESSORIES,
  KOMET_BODIES,
  KOMET_FACES,
  KOMET_PALETTES,
  KometAvatar,
  describeKometLook,
  readKometLook,
  sameKometLook,
  type KometLook,
} from "@kozmo/ui/KometAvatar";
import { api, isApiError, type AccountKomet } from "../../../lib/account/api";
import { errorMessage, isSignedOut } from "../../../lib/account/errors";
import {
  refreshAccount,
  setSignedOut,
  useAccount,
} from "../../../lib/account/session";
import {
  AccountPage,
  Loading,
  SignInPrompt,
  ServiceError,
  ServiceUnavailable,
} from "../AccountLayout";
import { FormError, FormStatus } from "../Form";
import { useApiData } from "../useApiData";

const STORAGE_KEY = "kozmo.kometStudio";

function readStoredLook(): KometLook | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? readKometLook(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function storeLook(look: KometLook) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(look));
  } catch {
    // The studio still works; the choice is not remembered.
  }
}

type Part = keyof KometLook;

const PARTS: {
  part: Part;
  legend: string;
  options: Record<string, { label: string }>;
}[] = [
  { part: "body", legend: "Body", options: KOMET_BODIES },
  { part: "face", legend: "Face", options: KOMET_FACES },
  { part: "palette", legend: "Color", options: KOMET_PALETTES },
  { part: "accessory", legend: "Accessory", options: KOMET_ACCESSORIES },
];

function Choices({
  look,
  onChange,
}: {
  look: KometLook;
  onChange: (look: KometLook) => void;
}) {
  return (
    <div className="komet-choices">
      {PARTS.map(({ part, legend, options }) => (
        <fieldset key={part} className="komet-choice-group">
          <legend className="small-label">{legend}</legend>
          <div className="komet-options">
            {Object.entries(options).map(([value, option]) => {
              const preview = { ...look, [part]: value } as KometLook;
              return (
                <label key={value} className="komet-option">
                  <input
                    type="radio"
                    name={`komet-${part}`}
                    value={value}
                    checked={look[part] === value}
                    onChange={() => onChange(preview)}
                  />
                  <span className="komet-option-face">
                    {part === "palette" ? (
                      <span
                        className="komet-swatch"
                        style={{
                          background:
                            KOMET_PALETTES[value as KometLook["palette"]].color,
                        }}
                        aria-hidden="true"
                      />
                    ) : (
                      <KometAvatar look={preview} size={56} />
                    )}
                    <span>{option.label}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

const loadKomet = (signal: AbortSignal) => api.komet(signal);

function AccountLook({
  draft,
  onApply,
}: {
  draft: KometLook;
  onApply: (look: KometLook) => void;
}) {
  const saved = useApiData(loadKomet);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  if (saved.state.status === "loading")
    return <Loading>Loading your account look…</Loading>;
  if (saved.state.status === "failed")
    return (
      <div className="account-prompt">
        <FormError>{errorMessage(saved.state.error, "komet")}</FormError>
        <button type="button" className="site-button" onClick={saved.reload}>
          Try again
        </button>
      </div>
    );
  const current: AccountKomet = saved.state.data;
  const accountLook = readKometLook(current.komet);
  const unchanged = sameKometLook(accountLook, draft);

  async function save() {
    if (pending || unchanged) return;
    setPending(true);
    setFailure(null);
    setStatus("");
    try {
      const result = await api.saveKomet({
        account_id: current.account_id,
        komet: draft,
        revision: current.revision,
      });
      saved.replace(result);
      setStatus(
        "Saved to your account. In Kozmo, choose Apply account look in a Komet’s avatar editor to use it.",
      );
    } catch (error) {
      if (isSignedOut(error)) setSignedOut();
      setFailure(errorMessage(error, "komet"));
      if (isApiError(error) && error.status === 409) {
        try {
          saved.replace(await api.komet());
        } catch {
          // Keep the message; the user can reload.
        }
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="komet-account">
      <div className="komet-account-current">
        {accountLook ? (
          <>
            <KometAvatar
              look={accountLook}
              size={88}
              title={`Account look: ${describeKometLook(accountLook)}`}
            />
            <p>
              <span className="small-label">Saved on your account</span>
              {describeKometLook(accountLook)}
            </p>
          </>
        ) : (
          <p>
            <span className="small-label">Saved on your account</span>
            No look saved yet.
          </p>
        )}
      </div>
      {failure && <FormError>{failure}</FormError>}
      <FormStatus>{status}</FormStatus>
      <div className="actions">
        <button
          type="button"
          className="site-button primary"
          onClick={save}
          aria-disabled={pending || unchanged || undefined}
        >
          {pending && <span className="spinner" aria-hidden="true" />}
          {pending
            ? "Saving…"
            : unchanged
              ? "Saved to account"
              : "Save to account"}
        </button>
        {accountLook && !unchanged && (
          <button
            type="button"
            className="site-button"
            onClick={() => onApply(accountLook)}
          >
            Use account look
          </button>
        )}
      </div>
    </div>
  );
}

export function KometsPage() {
  const account = useAccount();
  const [look, setLook] = useState<KometLook>(DEFAULT_KOMET_LOOK);
  useEffect(() => {
    const stored = readStoredLook();
    if (stored) setLook(stored);
  }, []);

  function change(next: KometLook) {
    setLook(next);
    storeLook(next);
  }

  let accountPanel: ReactNode;
  switch (account.status) {
    case "loading":
      accountPanel = <Loading>Checking your account…</Loading>;
      break;
    case "signed-out":
      accountPanel = (
        <SignInPrompt returnPath="/komets/">
          Sign in to save this look to your account and load it on any desktop.
        </SignInPrompt>
      );
      break;
    case "unavailable":
      accountPanel = <ServiceUnavailable />;
      break;
    case "error":
      accountPanel = <ServiceError onRetry={() => void refreshAccount()} />;
      break;
    case "signed-in":
      accountPanel = (
        <AccountLook key={account.profile.id} draft={look} onApply={change} />
      );
  }

  return (
    <AccountPage
      title="Komet Studio."
      lead="Choose a body, face, color and accessory. Save the look to your account to use it on every desktop."
      aside={
        <aside className="account-note">
          <span className="small-label">On your desktops</span>
          <p>
            Each Komet keeps its own look in the desktop app. Your account holds
            one shared look that any Komet can apply.
          </p>
          <p>
            <Link className="text-link" href="/docs/komets/">
              About Komets
            </Link>
          </p>
        </aside>
      }
    >
      <section className="account-section" aria-labelledby="studio-title">
        <h2 id="studio-title">Your Komet</h2>
        <div className="komet-studio">
          <div className="komet-stage">
            <KometAvatar
              look={look}
              size={240}
              title={`Preview: ${describeKometLook(look)}`}
            />
            <p aria-live="polite">{describeKometLook(look)}</p>
            <button
              type="button"
              className="site-button compact"
              onClick={() => change(DEFAULT_KOMET_LOOK)}
            >
              Reset
            </button>
          </div>
          <Choices look={look} onChange={change} />
        </div>
      </section>
      <section className="account-section" aria-labelledby="account-look-title">
        <h2 id="account-look-title">Account look</h2>
        {accountPanel}
      </section>
    </AccountPage>
  );
}
