import { PromosPage } from "../../../components/admin/pages/PromosPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Promo codes",
  "Kozmo Cloud promo codes.",
  "/admin/promos/",
);

export default function Page() {
  return <PromosPage />;
}
