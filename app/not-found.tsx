import Link from "next/link";
import { Mascot } from "@kozmo/ui";
import { SiteShell } from "../components/SiteChrome";
import { pageMetadata } from "../lib/metadata";
export const metadata = pageMetadata(
  "Page not found",
  "This page could not be found. Return to Kozmo or open the documentation.",
  "/404.html",
);
export default function NotFound() {
  return (
    <SiteShell>
      <section className="not-found wrap">
        <div>
          <span className="small-label">404 / Page not found</span>
          <h1 id="content" tabIndex={-1}>
            A little
            <br />
            off course.
          </h1>
          <p>
            This page does not exist, or it described an earlier Kozmo. Head
            back to the start or find your way through the docs.
          </p>
          <div className="actions">
            <Link className="site-button primary" href="/">
              Back to Kozmo
            </Link>
            <Link className="site-button" href="/docs/">
              Open the docs
            </Link>
          </div>
        </div>
        <Mascot size={300} />
      </section>
    </SiteShell>
  );
}
