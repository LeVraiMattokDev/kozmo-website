import { PricingPage } from "../../components/account/pages/PricingPage";
import { privatePageMetadata } from "../../lib/metadata";

export const metadata = privatePageMetadata(
  "Model prices",
  "Credit prices for the models Kozmo Cloud offers.",
  "/pricing/",
);

export default function Page() {
  return <PricingPage />;
}
