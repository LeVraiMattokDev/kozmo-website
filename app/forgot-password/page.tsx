import { ForgotPasswordPage } from "../../components/account/pages/PasswordPages";
import { privatePageMetadata } from "../../lib/metadata";

export const metadata = privatePageMetadata(
  "Reset your password",
  "Get a link to choose a new password for your Kozmo account.",
  "/forgot-password/",
);

export default function Page() {
  return <ForgotPasswordPage />;
}
