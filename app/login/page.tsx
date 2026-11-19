import { LoginPage } from "../../components/account/pages/LoginPage";
import { privatePageMetadata } from "../../lib/metadata";

export const metadata = privatePageMetadata(
  "Sign in",
  "Sign in to your Kozmo account to manage Kozmo Cloud credits, sessions and your Komet look.",
  "/login/",
);

export default function Page() {
  return <LoginPage />;
}
