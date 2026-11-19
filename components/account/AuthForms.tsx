"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { api, isApiError, type Profile } from "../../lib/account/api";
import { errorMessage } from "../../lib/account/errors";
import { setSignedIn } from "../../lib/account/session";
import {
  currentPasswordError,
  emailError,
  nameError,
  newPasswordError,
  normalizeEmail,
  PASSWORD_MIN,
} from "../../lib/account/validation";
import { Field, FormError, SubmitButton, focusFirstInvalid } from "./Form";

type Errors = Partial<Record<"name" | "email" | "password", string | null>>;

function hasErrors(errors: Errors) {
  return Object.values(errors).some(Boolean);
}

export function ShowPassword({
  shown,
  onChange,
}: {
  shown: boolean;
  onChange: (shown: boolean) => void;
}) {
  return (
    <label className="checkbox">
      <input
        type="checkbox"
        checked={shown}
        onChange={(event) => onChange(event.target.checked)}
      />
      Show password
    </label>
  );
}

export function SignInForm({
  onSignedIn,
  forgotHref = "/forgot-password/",
}: {
  onSignedIn: (profile: Profile) => void;
  forgotHref?: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [checked, setChecked] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const validate = (next = { email, password }): Errors => ({
    email: emailError(next.email),
    password: currentPasswordError(next.password),
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const found = validate();
    setChecked(true);
    setErrors(found);
    setFailure(null);
    if (hasErrors(found)) {
      requestAnimationFrame(() => focusFirstInvalid(form.current));
      return;
    }
    setPending(true);
    try {
      const profile = await api.login(normalizeEmail(email), password);
      setSignedIn(profile);
      onSignedIn(profile);
    } catch (error) {
      setFailure(errorMessage(error, "sign-in"));
      setPending(false);
    }
  }

  return (
    <form
      ref={form}
      className="form-stack"
      // POST, so a submit before the page script runs never puts the
      // address or password in the URL, history or server logs.
      method="post"
      onSubmit={submit}
      noValidate
      aria-busy={pending || undefined}
    >
      {failure && <FormError>{failure}</FormError>}
      <Field
        label="Email address"
        type="email"
        name="email"
        autoComplete="username"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        value={email}
        error={errors.email}
        onChange={(event) => {
          setEmail(event.target.value);
          if (checked)
            setErrors((old) => ({
              ...old,
              email: emailError(event.target.value),
            }));
        }}
      />
      <Field
        label="Password"
        type={shown ? "text" : "password"}
        name="password"
        autoComplete="current-password"
        required
        value={password}
        error={errors.password}
        onChange={(event) => {
          setPassword(event.target.value);
          if (checked)
            setErrors((old) => ({
              ...old,
              password: currentPasswordError(event.target.value),
            }));
        }}
      />
      <div className="form-row">
        <ShowPassword shown={shown} onChange={setShown} />
        <Link className="text-link" href={forgotHref}>
          Forgot your password?
        </Link>
      </div>
      <div className="actions">
        <SubmitButton
          pending={pending}
          label="Sign in"
          pendingLabel="Signing in…"
        />
      </div>
    </form>
  );
}

export function RegisterForm({
  onRegistered,
  signInHref,
  onSignIn,
}: {
  onRegistered: (profile: Profile) => void;
  /** Where "Sign in instead" goes when the email is already in use. */
  signInHref?: string;
  onSignIn?: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [checked, setChecked] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const found: Errors = {
      name: nameError(name),
      email: emailError(email),
      password: newPasswordError(password),
    };
    setChecked(true);
    setErrors(found);
    setFailure(null);
    setEmailTaken(false);
    if (hasErrors(found)) {
      requestAnimationFrame(() => focusFirstInvalid(form.current));
      return;
    }
    setPending(true);
    try {
      const profile = await api.register(
        normalizeEmail(email),
        password,
        name.trim(),
      );
      setSignedIn(profile);
      onRegistered(profile);
    } catch (error) {
      setEmailTaken(isApiError(error) && error.code === "email_in_use");
      setFailure(errorMessage(error, "register"));
      setPending(false);
    }
  }

  return (
    <form
      ref={form}
      className="form-stack"
      // POST, so a submit before the page script runs never puts the
      // address or password in the URL, history or server logs.
      method="post"
      onSubmit={submit}
      noValidate
      aria-busy={pending || undefined}
    >
      {failure && (
        <FormError>
          {failure}
          {emailTaken && (signInHref || onSignIn) && (
            <>
              {" "}
              {onSignIn ? (
                <button
                  type="button"
                  className="inline-link"
                  onClick={onSignIn}
                >
                  Go to sign in
                </button>
              ) : (
                <Link href={signInHref!}>Go to sign in</Link>
              )}
            </>
          )}
        </FormError>
      )}
      <Field
        label="Display name (optional)"
        type="text"
        name="name"
        autoComplete="nickname"
        maxLength={240}
        value={name}
        error={errors.name}
        onChange={(event) => {
          setName(event.target.value);
          if (checked)
            setErrors((old) => ({
              ...old,
              name: nameError(event.target.value),
            }));
        }}
      />
      <Field
        label="Email address"
        type="email"
        name="email"
        autoComplete="username"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        value={email}
        error={errors.email}
        onChange={(event) => {
          setEmail(event.target.value);
          if (checked)
            setErrors((old) => ({
              ...old,
              email: emailError(event.target.value),
            }));
        }}
      />
      <Field
        label="New password"
        type={shown ? "text" : "password"}
        name="new-password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN}
        value={password}
        error={errors.password}
        hint={`At least ${PASSWORD_MIN} characters.`}
        onChange={(event) => {
          setPassword(event.target.value);
          if (checked)
            setErrors((old) => ({
              ...old,
              password: newPasswordError(event.target.value),
            }));
        }}
      />
      <ShowPassword shown={shown} onChange={setShown} />
      <div className="actions">
        <SubmitButton
          pending={pending}
          label="Create account"
          pendingLabel="Creating account…"
        />
      </div>
    </form>
  );
}
