"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { api, downloadExport, type Profile } from "../../../lib/account/api";
import { errorMessage, isSignedOut } from "../../../lib/account/errors";
import { setSignedIn, setSignedOut } from "../../../lib/account/session";
import {
  currentPasswordError,
  nameError,
} from "../../../lib/account/validation";
import { setNotice } from "../../../lib/account/notice";
import { AccountNav, AccountPage, RequireAccount } from "../AccountLayout";
import { Dialog } from "../Dialog";
import { Field, FormError, FormStatus, SubmitButton } from "../Form";

function useRequest() {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  async function run(
    action: () => Promise<string | void>,
    context: Parameters<typeof errorMessage>[1],
  ) {
    if (pending) return false;
    setPending(true);
    setFailure(null);
    setStatus("");
    try {
      const message = await action();
      if (message) setStatus(message);
      return true;
    } catch (error) {
      if (isSignedOut(error)) setSignedOut();
      setFailure(errorMessage(error, context));
      return false;
    } finally {
      setPending(false);
    }
  }
  return { pending, failure, status, setFailure, run };
}

function ProfileForm({ profile }: { profile: Profile }) {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(profile.name);
  const [error, setError] = useState<string | null>(null);
  const request = useRequest();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = nameError(name);
    setError(found);
    if (found) {
      input.current?.focus();
      return;
    }
    await request.run(async () => {
      const updated = await api.updateProfile({ name: name.trim() });
      setName(updated.name);
      setSignedIn(updated);
      return "Profile saved.";
    }, "profile");
  }

  return (
    <form
      className="form-stack"
      onSubmit={submit}
      noValidate
      aria-busy={request.pending || undefined}
    >
      {request.failure && <FormError>{request.failure}</FormError>}
      <FormStatus>{request.status}</FormStatus>
      <Field
        label="Display name (optional)"
        type="text"
        name="name"
        autoComplete="nickname"
        maxLength={240}
        inputRef={input}
        value={name}
        error={error}
        hint="Shown on your account pages and in the desktop app."
        onChange={(event) => {
          setName(event.target.value);
          if (error) setError(nameError(event.target.value));
        }}
      />
      <div className="field">
        <span className="field-label" id="email-label">
          Email address
        </span>
        <p className="field-value" aria-labelledby="email-label">
          {profile.email}
        </p>
      </div>
      <div className="actions">
        <SubmitButton
          pending={request.pending}
          label="Save profile"
          pendingLabel="Saving…"
        />
      </div>
    </form>
  );
}

function AnalyticsForm({ profile }: { profile: Profile }) {
  const enabled = profile.preferences.analytics === true;
  const [checked, setChecked] = useState(enabled);
  const request = useRequest();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await request.run(async () => {
      // Preferences are replaced as a whole, so keep the other entries.
      const updated = await api.updateProfile({
        preferences: { ...profile.preferences, analytics: checked },
      });
      setSignedIn(updated);
      return checked
        ? "Usage analytics are on."
        : "Usage analytics are off. Your recorded signals were deleted.";
    }, "profile");
  }

  return (
    <form
      className="form-stack"
      onSubmit={submit}
      aria-busy={request.pending || undefined}
    >
      {request.failure && <FormError>{request.failure}</FormError>}
      <FormStatus>{request.status}</FormStatus>
      <label className="checkbox">
        <input
          type="checkbox"
          name="analytics"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
        />
        Send usage analytics from the desktop app
      </label>
      <div className="actions">
        <SubmitButton
          pending={request.pending}
          label="Save analytics choice"
          pendingLabel="Saving…"
          variant="secondary"
        />
      </div>
    </form>
  );
}

function ExportButton() {
  const request = useRequest();
  async function download() {
    await request.run(async () => {
      const blob = await downloadExport();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "kozmo-account.json";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      return "Your account data was downloaded as kozmo-account.json.";
    }, "export");
  }
  return (
    <div className="form-stack">
      {request.failure && <FormError>{request.failure}</FormError>}
      <FormStatus>{request.status}</FormStatus>
      <div className="actions">
        <button
          type="button"
          className="site-button"
          onClick={download}
          aria-disabled={request.pending || undefined}
        >
          {request.pending && <span className="spinner" aria-hidden="true" />}
          {request.pending ? "Preparing download…" : "Download account data"}
        </button>
      </div>
    </div>
  );
}

function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const request = useRequest();

  function close() {
    if (request.pending) return;
    setOpen(false);
    setPassword("");
    setError(null);
    request.setFailure(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = currentPasswordError(password);
    setError(found);
    if (found) {
      input.current?.focus();
      return;
    }
    const deleted = await request.run(async () => {
      await api.deleteAccount(password);
    }, "delete");
    if (deleted) onDeleted();
    else {
      setPassword("");
      input.current?.focus();
    }
  }

  return (
    <>
      <div className="actions">
        <button
          type="button"
          className="site-button danger"
          onClick={() => setOpen(true)}
        >
          Delete account…
        </button>
      </div>
      <Dialog open={open} title="Delete your Kozmo account?" onClose={close}>
        <p>
          This deletes your profile, sessions, wallet and remaining credits,
          Komet look and analytics signals at once, and signs out every desktop
          app. It cannot be undone.
        </p>
        <form
          className="form-stack"
          onSubmit={submit}
          noValidate
          aria-busy={request.pending || undefined}
        >
          {request.failure && <FormError>{request.failure}</FormError>}
          <Field
            label="Password"
            type="password"
            name="password"
            autoComplete="current-password"
            autoFocus
            inputRef={input}
            value={password}
            error={error}
            hint="Enter your password to confirm."
            onChange={(event) => {
              setPassword(event.target.value);
              if (error) setError(currentPasswordError(event.target.value));
            }}
          />
          <div className="actions">
            <SubmitButton
              pending={request.pending}
              label="Permanently delete account"
              pendingLabel="Deleting account…"
              variant="danger"
            />
            <button type="button" className="site-button" onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

function Settings({
  profile,
  onDeleted,
}: {
  profile: Profile;
  onDeleted: () => void;
}) {
  return (
    <>
      <section className="account-section" aria-labelledby="profile-title">
        <h2 id="profile-title">Profile</h2>
        <ProfileForm profile={profile} />
      </section>
      <section className="account-section" aria-labelledby="password-title">
        <h2 id="password-title">Password</h2>
        <p>
          To change your password, send yourself a reset link. Changing it signs
          out every browser and desktop app.
        </p>
        <div className="actions">
          <Link className="site-button" href="/forgot-password/">
            Send a reset link
          </Link>
        </div>
      </section>
      <section className="account-section" aria-labelledby="analytics-title">
        <h2 id="analytics-title">Usage analytics</h2>
        <p>
          Off unless you turn it on. When on, a signed-in desktop app reports,
          at most once a day each, that it opened, its operating system family
          and release, which agent integrations finished or failed a turn, and
          whether you compacted a conversation or attached files. It never sends
          prompts, messages, files, paths, model names or error text. Signals
          are kept for up to 31 days. Turning analytics off deletes them.
        </p>
        <AnalyticsForm profile={profile} />
      </section>
      <section className="account-section" aria-labelledby="export-title">
        <h2 id="export-title">Your data</h2>
        <p>
          Download a JSON file with your profile, active sessions, Komet look,
          analytics signals and wallet history. It contains no passwords or
          session secrets.
        </p>
        <ExportButton />
      </section>
      <section
        className="account-section danger-zone"
        aria-labelledby="delete-title"
      >
        <h2 id="delete-title">Delete account</h2>
        <p>
          Deletes your profile, sessions, wallet and remaining credits, Komet
          look and analytics signals, and signs out every desktop app. Kozmo
          Cloud keeps anonymous accounting records of past charges.
        </p>
        <DeleteAccount onDeleted={onDeleted} />
      </section>
    </>
  );
}

export function SettingsPage() {
  const router = useRouter();
  return (
    <AccountPage
      title="Settings."
      lead="Your profile, analytics choice and account data."
      aside={<AccountNav />}
    >
      <RequireAccount returnPath="/account/settings/">
        {(profile) => (
          <Settings
            key={profile.id}
            profile={profile}
            onDeleted={() => {
              setNotice("account-deleted");
              setSignedOut();
              router.replace("/login/");
            }}
          />
        )}
      </RequireAccount>
    </AccountPage>
  );
}
