import { ModelsPage } from "../../../components/admin/pages/ModelsPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Models",
  "The Kozmo Cloud model catalog and credit rates.",
  "/admin/models/",
);

export default function Page() {
  return <ModelsPage />;
}
