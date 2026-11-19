import { SessionsPage } from "../../../components/account/pages/SessionsPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Sessions",
  "Browsers and desktop apps signed in to your Kozmo account.",
  "/account/sessions/",
);

export default function Page() {
  return <SessionsPage />;
}
