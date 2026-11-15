import { DocsContent, docPages } from "../../components/DocsContent";

import { pageMetadata } from "../../lib/metadata";
export const metadata = pageMetadata(
  "Get started with Kozmo",
  "Explore the demo, meet your bots and learn what you need to run the desktop app.",
  "/docs/",
);

export default function GettingStartedPage() {
  return <DocsContent page={docPages[0]} />;
}
