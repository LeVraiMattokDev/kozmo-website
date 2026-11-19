"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@kozmo/ui";
import {
  LogIn,
  ShieldCheck,
  UserPlus,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useAccount } from "../lib/account/session";

const ACCOUNT_PATHS = ["/account/", "/pricing/", "/komets/"];

/**
 * Sign-in links for visitors; the account, and the console for
 * administrators, once the service has said who is signed in.
 */
function UserMenu() {
  const path = usePathname();
  const account = useAccount();
  const profile = account.status === "signed-in" ? account.profile : null;
  const links: [string, string, LucideIcon, boolean][] = profile
    ? [
        [
          "Account",
          "/account/",
          UserRound,
          ACCOUNT_PATHS.some((prefix) => path.startsWith(prefix)),
        ],
        ...(profile.role === "admin"
          ? ([
              ["Admin", "/admin/", ShieldCheck, path.startsWith("/admin/")],
            ] as [string, string, LucideIcon, boolean][])
          : []),
      ]
    : [
        ["Login", "/login/", LogIn, path.startsWith("/login/")],
        ["Register", "/register/", UserPlus, path.startsWith("/register/")],
      ];
  return (
    <nav className="user-menu" aria-label="User menu">
      <ul>
        {links.map(([label, href, Icon, current]) => (
          <li key={href}>
            <Link
              className="header-account"
              href={href}
              aria-current={current ? "location" : undefined}
            >
              <Icon size={20} aria-hidden="true" />
              <span className="header-account-label">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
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
          <UserMenu />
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
