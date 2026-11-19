import { SettingsPage } from "../../../components/account/pages/SettingsPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Settings",
  "Your Kozmo account profile, analytics choice, data export and deletion.",
  "/account/settings/",
);

export default function Page() {
  return <SettingsPage />;
}
