import { NativeAuthorizePage } from "../../../components/account/pages/NativeAuthorizePage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Desktop sign-in",
  "Connect the Kozmo desktop app to your Kozmo Cloud account.",
  "/native/authorize/",
);

export default function Page() {
  return <NativeAuthorizePage />;
}
