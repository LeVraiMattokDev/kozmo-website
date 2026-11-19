import { SettlementPage } from "../../../components/admin/pages/SettlementPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Settlement",
  "Kozmo Cloud credit conversion, quotas and unresolved holds.",
  "/admin/settlement/",
);

export default function Page() {
  return <SettlementPage />;
}
