import { DocsContent, docPages } from "../../components/DocsContent";

export const metadata = {
  title: "Getting started",
  description:
    "Explore Kozmo and learn how the desktop workspace connects to local and remote agent backends.",
};

export default function GettingStartedPage() {
  return <DocsContent page={docPages[0]} />;
}
