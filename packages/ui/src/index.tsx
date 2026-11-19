"use client";
import React, { useEffect, useRef, useId } from "react";
import { X } from "lucide-react";

// The Kozmo mascot: one shared silhouette; eye shapes give each Komet face its character.
const mascotBody =
  "M28 30 C80 35 134 42 181 69 C215 89 234 117 230 151 C225 192 191 220 150 220 C106 220 75 190 75 152 C75 142 78 132 81 125 L28 84 Q20 78 32 75 L65 70 L23 38 Q15 28 28 30 Z";
const mascotEyes: Record<string, string> = {
  general:
    "M129 129 A12 12 0 0 1 153 129 V149 A12 12 0 0 1 129 149 Z M171 129 A12 12 0 0 1 195 129 V149 A12 12 0 0 1 171 149 Z",
  research:
    "M140 116 A19 19 0 1 1 140 154 A19 19 0 1 1 140 116 Z M184 116 A19 19 0 1 1 184 154 A19 19 0 1 1 184 116 Z",
  code: "M140 112 L118 134 L140 156 L151 145 L140 134 L151 123 Z M176 112 L198 134 L176 156 L165 145 L176 134 L165 123 Z",
  writing:
    "M129 129 A12 12 0 0 1 153 129 V149 A12 12 0 0 1 129 149 Z M178 126 H193 A8 8 0 0 1 193 142 H178 A8 8 0 0 1 178 126 Z",
};
const wordmarkPaths = [
  "M8 8 H24 V70 L62 32 H85 L43 74 L93 124 H67 L24 81 V124 H8 Z",
  "M139 30 A35 48 0 1 1 139 126 A35 48 0 1 1 139 30 Z M139 46 A19 32 0 1 1 139 110 A19 32 0 1 1 139 46 Z",
  "M192 32 H254 V48 L219.36 108 H254 V124 H190 V108 L224.64 48 H192 Z",
  "M268 124 V32 H284 V43 C292 33 300 30 311 30 C325 30 335 37 339 49 C347 36 357 30 370 30 C388 30 400 44 400 66 V124 H384 V68 C384 54 379 46 370 46 C359 46 350 57 350 70 V124 H334 V68 C334 54 328 46 318 46 C305 46 284 57 284 70 V124 Z",
  "M449 30 A35 48 0 1 1 449 126 A35 48 0 1 1 449 30 Z M449 46 A19 32 0 1 1 449 110 A19 32 0 1 1 449 46 Z",
];

export function Mascot({
  kind = "general",
  size = 32,
  className,
}: {
  kind?: string;
  size?: number;
  className?: string;
}) {
  const eyes = Object.hasOwn(mascotEyes, kind)
    ? mascotEyes[kind]
    : mascotEyes.general;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={`${mascotBody} ${eyes}`} fillRule="evenodd" stroke="none" />
    </svg>
  );
}

export function Logo({
  size = 28,
  wordmark = true,
}: {
  size?: number;
  wordmark?: boolean;
}) {
  return (
    <span
      className="k-logo"
      role={wordmark ? "img" : undefined}
      aria-label={wordmark ? "Kozmo" : undefined}
    >
      <Mascot size={size} />
      {wordmark && (
        <svg
          className="k-wordmark"
          viewBox="0 0 496 140"
          width={size * 3.54}
          height={size}
          style={{ width: size * 3.54, height: size }}
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          {wordmarkPaths.map((d, index) => (
            <path key={index} d={d} fillRule="evenodd" stroke="none" />
          ))}
        </svg>
      )}
    </span>
  );
}
export function Button({
  variant = "secondary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
}) {
  return (
    <button
      className={`k-button k-button-${variant} ${className}`}
      {...props}
    />
  );
}
export function Badge({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <span className={`k-badge ${className}`}>{children}</span>;
}
export function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="k-empty">
      <Logo wordmark={false} size={38} />
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}
export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="k-modal"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="k-modal-header">
        <h2 id={id}>{title}</h2>
        <button
          className="k-icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>
      <div className="k-modal-body">{children}</div>
    </dialog>
  );
}
