"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@kozmo/ui";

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
        <Link
          className="site-button primary header-demo"
          href="/demo/"
          prefetch={false}
        >
          Open the demo
        </Link>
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
            Your own team of AI bots.
            <br />
            On your desktop. With your accounts.
          </p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <div>
            <span>Product</span>
            <Link href="/features/">Features</Link>
            <Link href="/download/">Build from source</Link>
            <Link href="/demo/" prefetch={false}>
              Browser demo
            </Link>
          </div>
          <div>
            <span>Project</span>
            <Link href="/about/">About Kozmo</Link>
            <Link href="/community/">Community</Link>
            <Link href="/docs/">Documentation</Link>
          </div>
          <div>
            <span>Your data</span>
            <Link href="/docs/security/">Security</Link>
            <Link href="/privacy/">Privacy</Link>
            <Link href="/docs/local/">Local storage</Link>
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
