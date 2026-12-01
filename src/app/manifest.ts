import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "R K & Sons — Ethnic & Casual Fabrics",
    short_name: "R K & Sons",
    description:
      "Pure cotton & rayon unstitched suits, men's shirts, formal pants, kurta-pajama & cotton bedsheets from Tanda, Ambedkar Nagar.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#6B1D2F",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}

