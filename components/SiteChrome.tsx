"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@kozmo/ui";
import { UserRound } from "lucide-react";
import { useAccount } from "../lib/account/session";

const ACCOUNT_PATHS = [
  "/account/",
  "/login/",
  "/register/",
  "/pricing/",
  "/komets/",
];

function AccountLink() {
  const path = usePathname();
  const account = useAccount();
  const signedIn = account.status === "signed-in";
  const current = ACCOUNT_PATHS.some((prefix) => path.startsWith(prefix));
  return (
    <Link
      className="header-account"
      href={signedIn ? "/account/" : "/login/"}
      aria-current={current ? "location" : undefined}
    >
      <UserRound size={20} aria-hidden="true" />
      <span className="header-account-label">
        {signedIn ? "Account" : "Sign in"}
      </span>
    </Link>
  );
}

export function Header() {
  const path = usePathname();
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="site-header wrap">
        <nav className="site-nav" aria-label="Primary">
          {[
            ["Features", "/features/"],
            ["Docs", "/docs/"],
            ["Download", "/download/"],
            ["Community", "/community/"],
          ].map(([name, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={
                path === href
                  ? "page"
                  : path.startsWith(href)
                    ? "location"
                    : undefined
              }
            >
              {name}
            </Link>
          ))}
        </nav>
        <Link className="site-brand" href="/" aria-label="Kozmo home">
          <Logo size={32} />
        </Link>
        <div className="header-actions">
          <AccountLink />
          <Link className="site-button primary header-cta" href="/download/">
            Build from source
          </Link>
        </div>
      </header>
    </>
  );
}

export function Footer() {
  return (
    <footer className="site-footer wrap">
      <div className="footer-top">
        <div className="footer-brand">
          <Link href="/" aria-label="Kozmo home">
            <Logo size={32} />
          </Link>
          <p>
            A GUI for your coding agents.
            <br />
            On your desktop. With your accounts.
          </p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <div>
            <span>Product</span>
            <Link href="/features/">Features</Link>
            <Link href="/download/">Build from source</Link>
            <Link href="/docs/providers/">Supported agents</Link>
          </div>
          <div>
            <span>Project</span>
            <Link href="/about/">About Kozmo</Link>
            <Link href="/community/">Community</Link>
            <Link href="/docs/">Documentation</Link>
          </div>
          <div>
            <span>Your data</span>
            <Link href="/docs/security/">Security and storage</Link>
            <Link href="/privacy/">Privacy</Link>
            <Link href="/docs/kozmo-cloud/">Kozmo Cloud credits</Link>
            <Link href="/account/">Your account</Link>
          </div>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Kozmo contributors</span>
        <span>Beta. MIT licensed. Source access is currently private.</span>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      <Header />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
