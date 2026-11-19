import { AdjustmentsPage } from "../../../components/admin/pages/AdjustmentsPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Adjustments",
  "Kozmo Cloud wallet adjustments.",
  "/admin/adjustments/",
);

export default function Page() {
  return <AdjustmentsPage />;
}
