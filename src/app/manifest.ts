import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION } from "@/config/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Yearwoven — Deco My Wall",
    short_name: "Deco My Wall",
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#0b2522",
    theme_color: "#0b2522",
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
