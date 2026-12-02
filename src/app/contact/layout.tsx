import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact R K & Sons — Tanda Showroom & WhatsApp Desk",
  description:
    "Call or WhatsApp R K & Sons Men's (8887545425) or Women's (7860711856) department, visit our Chintaura Road, Tanda showroom, or submit a fabric query.",
  path: "/contact",
  image: "/images/showroom-tanda.jpg",
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}

