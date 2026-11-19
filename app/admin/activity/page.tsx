import { ActivityPage } from "../../../components/admin/pages/ActivityPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Activity",
  "Kozmo Cloud registrations, sessions and access changes.",
  "/admin/activity/",
);

export default function Page() {
  return <ActivityPage />;
}
