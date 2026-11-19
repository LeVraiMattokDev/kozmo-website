import { FinancePage } from "../../../components/admin/pages/FinancePage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Finance",
  "Kozmo Cloud credits granted and charged, and upstream cost.",
  "/admin/finance/",
);

export default function Page() {
  return <FinancePage />;
}
