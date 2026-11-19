import { ConsolePage } from "../../components/admin/pages/ConsolePage";
import { privatePageMetadata } from "../../lib/metadata";

export const metadata = privatePageMetadata(
  "Console",
  "The Kozmo Cloud operator console.",
  "/admin/",
);

export default function Page() {
  return <ConsolePage />;
}
