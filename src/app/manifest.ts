import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Plainly",
    short_name: "Plainly",
    description: "Understand any bill, contract, notice or suspicious message before you sign or pay.",
    start_url: "/app",
    display: "standalone",
    background_color: "#f6f3ec",
    theme_color: "#1d4d3f",
    categories: ["finance", "productivity", "utilities"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Analyze a document", url: "/app" },
      { name: "Compare two versions", url: "/compare" },
      { name: "My deadlines", url: "/vault" },
    ],
  };
}
