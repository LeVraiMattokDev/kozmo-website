import { ResetPasswordPage } from "../../components/account/pages/PasswordPages";
import { privatePageMetadata } from "../../lib/metadata";

export const metadata = privatePageMetadata(
  "Choose a new password",
  "Choose a new password for your Kozmo account.",
  "/reset-password/",
);

export default function Page() {
  return <ResetPasswordPage />;
}
