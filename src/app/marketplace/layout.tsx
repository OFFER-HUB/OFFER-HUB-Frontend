import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = generatePageMetadata({
  title: "Marketplace",
  description:
    "Hire freelancers and buy services on OfferHub. Payments are locked in a Stellar escrow and released to the freelancer's wallet.",
  path: "/marketplace",
});

export default function MarketplaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
