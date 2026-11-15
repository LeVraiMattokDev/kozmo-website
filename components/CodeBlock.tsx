"use client";

import { useRef, useState, type ReactNode } from "react";

export function CodeBlock({ children }: { children: ReactNode }) {
  const code = useRef<HTMLPreElement>(null);
  const [status, setStatus] = useState("");
  return (
    <div className="code-sample">
      <div className="code-sample-actions">
        <span role="status">{status}</span>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                code.current?.textContent ?? "",
              );
              setStatus("Copied");
            } catch {
              setStatus("Select the code to copy it.");
              code.current?.focus();
            }
          }}
        >
          Copy code
        </button>
      </div>
      <pre ref={code} tabIndex={0} aria-label="Code sample">
        {children}
      </pre>
    </div>
  );
}
