"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

type Item = { slug: string; title: string; group: string; href: string };

export function DocsNavigation({
  current,
  items,
}: {
  current: string;
  items: Item[];
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="docs-navigation">
      <button
        className="docs-nav-toggle"
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>
          Contents: {items.find((item) => item.slug === current)?.title}
        </span>
        <ChevronDown aria-hidden="true" size={18} />
      </button>
      <nav
        id={id}
        className={`docs-sidebar ${open ? "is-open" : ""}`}
        aria-label="Documentation"
      >
        {items.map((item, index) => (
          <div className="docs-nav-entry" key={item.slug}>
            {(index === 0 || items[index - 1].group !== item.group) && (
              <span className="docs-nav-group">{item.group}</span>
            )}
            <Link
              href={item.href}
              className={item.slug === current ? "active" : undefined}
              aria-current={item.slug === current ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.title}
            </Link>
          </div>
        ))}
      </nav>
    </div>
  );
}
