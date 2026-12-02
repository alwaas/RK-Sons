import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Track Your Order & Download GST Tax Receipt",
  description:
    "Track live courier dispatch status, AWB number, and print 5% GST retail invoices for your R K & Sons order.",
  path: "/orders",
});

export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return children;
}

