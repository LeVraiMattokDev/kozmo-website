import { WalletPage } from "../../../components/account/pages/WalletPage";
import { privatePageMetadata } from "../../../lib/metadata";

export const metadata = privatePageMetadata(
  "Wallet",
  "Your Kozmo Cloud credit balance, promo codes and credit history.",
  "/account/wallet/",
);

export default function Page() {
  return <WalletPage />;
}
