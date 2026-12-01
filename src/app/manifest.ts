import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Kairos Club",
    short_name: "Kairos Club",
    description: "El club de Kairos Barbería.",
    lang: "es-AR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#11110f",
    background_color: "#11110f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ]
  };
}
