"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/account/api";
import { errorMessage } from "../../lib/account/errors";
import { setSignedOut } from "../../lib/account/session";
import { FormError } from "./Form";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function signOut() {
    if (pending) return;
    setPending(true);
    setFailure(null);
    try {
      await api.logout();
      setSignedOut();
      router.replace("/login/");
    } catch (error) {
      setFailure(errorMessage(error, "load"));
      setPending(false);
    }
  }

  return (
    <div className="sign-out">
      <button
        type="button"
        className="site-button"
        onClick={signOut}
        aria-disabled={pending || undefined}
      >
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? "Signing out…" : "Sign out"}
      </button>
      {failure && <FormError>{failure}</FormError>}
    </div>
  );
}
