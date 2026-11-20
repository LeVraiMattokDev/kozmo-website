import { DocsContent, docPages } from "../../components/DocsContent";

import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Get started with Kozmo",
  "Start the app, let it find a container engine, connect a provider and make your first bot.",
  "/docs/",
);

export default function GettingStartedPage() {
  return <DocsContent page={docPages[0]} />;
}
