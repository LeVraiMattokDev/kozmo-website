"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";

export function Field({
  label,
  error,
  hint,
  inputRef,
  ...input
}: {
  label: string;
  error?: string | null;
  hint?: ReactNode;
  inputRef?: RefObject<HTMLInputElement | null>;
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={inputRef}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...input}
      />
      {error && (
        <p className="field-error" id={errorId}>
          <AlertCircle size={15} aria-hidden="true" />
          {error}
        </p>
      )}
      {hint && (
        <p className="field-hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  );
}

/** A form-level error, announced when it appears. */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <div className="form-message form-error" role="alert">
      <AlertCircle size={18} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

/** A confirmation, announced politely. Keep it mounted and change its text. */
export function FormStatus({ children }: { children: ReactNode }) {
  return (
    <div className="form-status" role="status">
      {children && (
        <div className="form-message form-success">
          <CheckCircle2 size={18} aria-hidden="true" />
          <div>{children}</div>
        </div>
      )}
    </div>
  );
}

/**
 * A submit button that stays focusable while its request runs. The form's
 * submit handler must ignore submissions while `pending` is true.
 */
export function SubmitButton({
  pending,
  label,
  pendingLabel,
  variant = "primary",
}: {
  pending: boolean;
  label: string;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  return (
    <button
      type="submit"
      className={`site-button ${variant === "secondary" ? "" : variant}`}
      aria-disabled={pending || undefined}
      data-pending={pending || undefined}
    >
      {pending && <span className="spinner" aria-hidden="true" />}
      {pending ? pendingLabel : label}
    </button>
  );
}

/** Moves focus to the first field that has an error after a failed submit. */
export function focusFirstInvalid(form: HTMLFormElement | null) {
  const target = form?.querySelector<HTMLElement>('[aria-invalid="true"]');
  target?.focus();
}
