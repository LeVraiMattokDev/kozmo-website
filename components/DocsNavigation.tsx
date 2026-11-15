import Link from "next/link";

type Item = { slug: string; title: string; group: string; href: string };
export function DocsNavigation({
  current,
  items,
}: {
  current: string;
  items: Item[];
}) {
  return (
    <nav className="docs-sidebar" aria-label="Documentation">
      {items.map((item, index) => (
        <div className="docs-nav-entry" key={item.slug}>
          {(index === 0 || items[index - 1].group !== item.group) && (
            <span className="docs-nav-group">{item.group}</span>
          )}
          <Link
            href={item.href}
            aria-current={item.slug === current ? "page" : undefined}
          >
            {item.title}
          </Link>
        </div>
      ))}
    </nav>
  );
}
