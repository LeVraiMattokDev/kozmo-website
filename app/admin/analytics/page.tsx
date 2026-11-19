import { AnalyticsPage } from "../../../components/admin/pages/AnalyticsPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Analytics",
  "Kozmo Cloud usage analytics from opted-in desktops.",
  "/admin/analytics/",
);

export default function Page() {
  return <AnalyticsPage />;
}
