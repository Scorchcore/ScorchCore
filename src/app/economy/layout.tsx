import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Economy | ScorchCore Protocol",
  description:
    "Read Saigon testnet metrics and explore the ScorchCore emissions model without connecting a wallet.",
  path: "/economy",
});

export default function EconomyLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
