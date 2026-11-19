import { UsersPage } from "../../../components/admin/pages/UsersPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Users",
  "Kozmo Cloud accounts and access.",
  "/admin/users/",
);

export default function Page() {
  return <UsersPage />;
}
