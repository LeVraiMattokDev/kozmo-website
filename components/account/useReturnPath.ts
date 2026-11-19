"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_RETURN_PATH,
  safeReturnPath,
} from "../../lib/account/validation";

/** The allowlisted page named by `?next=`, read after hydration. */
export function useReturnPath(): string {
  const [path, setPath] = useState(DEFAULT_RETURN_PATH);
  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("next");
    setPath(safeReturnPath(next));
  }, []);
  return path;
}
