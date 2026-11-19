import { KometsPage } from "../../components/account/pages/KometsPage";
import { pageMetadata } from "../../lib/metadata";

export const metadata = pageMetadata(
  "Komet Studio",
  "Design a Komet avatar and save the look to your Kozmo account for every desktop.",
  "/komets/",
);

export default function Page() {
  return <KometsPage />;
}
