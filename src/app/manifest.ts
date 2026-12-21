import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Plainly",
    short_name: "Plainly",
    description: "Understand any bill, contract, notice or suspicious message before you sign or pay.",
    start_url: "/app",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#18181b",
    categories: ["finance", "productivity", "utilities"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Android and desktop Chrome or Edge: "Share" a message, photo or PDF straight to Plainly. See public/sw.js.
    share_target: {
      action: "/share",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        title: "title",
        text: "text",
        url: "url",
        files: [{ name: "files", accept: ["application/pdf", "image/*", "text/plain", ".pdf", ".txt", ".eml"] }],
      },
    },
    shortcuts: [
      { name: "Analyze a document", url: "/app" },
      { name: "Compare two versions", url: "/compare" },
      { name: "Practice spotting scams", url: "/practice" },
      { name: "My deadlines", url: "/vault" },
    ],
  };
}
