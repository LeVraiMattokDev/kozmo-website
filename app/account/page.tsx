import { OverviewPage } from "../../components/account/pages/OverviewPage";
import { privatePageMetadata } from "../../lib/metadata";

export const metadata = privatePageMetadata(
  "Your account",
  "Your Kozmo account: credits, sessions and settings.",
  "/account/",
);

export default function Page() {
  return <OverviewPage />;
}
