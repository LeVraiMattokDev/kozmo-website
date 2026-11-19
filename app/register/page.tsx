import { RegisterPage } from "../../components/account/pages/LoginPage";
import { privatePageMetadata } from "../../lib/metadata";

export const metadata = privatePageMetadata(
  "Create an account",
  "Create a Kozmo account for Kozmo Cloud models and a shared Komet look.",
  "/register/",
);

export default function Page() {
  return <RegisterPage />;
}
