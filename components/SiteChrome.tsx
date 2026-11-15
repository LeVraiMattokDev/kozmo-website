"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X, ChevronRight } from "lucide-react";
import { Logo } from "@kozmo/ui";
export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    navRef.current?.querySelector("a")?.focus();
    const dismiss = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <div className="site-masthead">
        <header
          className="site-header"
          ref={headerRef}
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              setOpen(false);
              menuRef.current?.focus();
            }
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setOpen(false);
          }}
        >
          <Link href="/" aria-label="Kozmo home">
            <Logo />
          </Link>
          <nav
            ref={navRef}
            id="primary-navigation"
            aria-label="Primary"
            className={open ? "site-nav open" : "site-nav"}
          >
            {[
              ["Features", "/features/"],
              ["Docs", "/docs/"],
              ["Download", "/download/"],
              ["Community", "/community/"],
            ].map(([name, url]) => (
              <Link
                key={url}
                href={url}
                aria-current={
                  path.replace(/\/$/, "") === url.replace(/\/$/, "")
                    ? "page"
                    : url !== "/" && path.startsWith(url)
                      ? "location"
                      : undefined
                }
                onClick={() => setOpen(false)}
              >
                {name}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <Link className="site-button small" href="/demo/" prefetch={false}>
              Try the demo
            </Link>
            <button
              type="button"
              ref={menuRef}
              className="mobile-menu k-icon-button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="primary-navigation"
              onClick={() => setOpen(!open)}
            >
              {open ? (
                <X aria-hidden="true" size={20} />
              ) : (
                <Menu aria-hidden="true" size={20} />
              )}
            </button>
          </div>
        </header>
      </div>
    </>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <Link href="/" aria-label="Kozmo home">
            <Logo />
          </Link>
          <p>AI agents for your computer and your servers.</p>
        </div>
        <div className="footer-links">
          <div>
            <span>Product</span>
            <Link href="/features/">Features</Link>
            <Link href="/download/">Download</Link>
            <Link href="/demo/" prefetch={false}>
              Try the demo
            </Link>
          </div>
          <div>
            <span>Explore</span>
            <Link href="/docs/">Documentation</Link>
            <Link href="/about/">About Kozmo</Link>
            <Link href="/community/">Community</Link>
          </div>
          <div>
            <span>Principles</span>
            <Link href="/docs/security/">Security</Link>
            <Link href="/privacy/">Privacy</Link>
            <Link href="/docs/architecture/">Open architecture</Link>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Kozmo contributors</span>
        <span>Source available under MIT.</span>
        <Link href="/about/">
          About the project <ChevronRight aria-hidden="true" size={12} />
        </Link>
      </div>
    </footer>
  );
}
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </div>
  );
}
