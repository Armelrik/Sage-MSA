import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sage MSA — Maison de Sagesse et d'Adoration",
    short_name: "Sage MSA",
    description: "La Parole • L'édification • Les témoignages • Les actualités",
    start_url: "/",
    display: "standalone",
    background_color: "#071D4D",
    theme_color: "#102F78",
    lang: "fr",
    icons: [
      { src: "/brand/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
