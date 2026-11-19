import { DocsContent, docPages } from "../../components/DocsContent";

import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Get started with Kozmo",
  "Build the desktop app, connect an agent CLI, open a project and send your first message.",
  "/docs/",
);

export default function GettingStartedPage() {
  return <DocsContent page={docPages[0]} />;
}
