import type { NextConfig } from "next";

/**
 * Sent with every response. There is no script policy on purpose: Next's
 * inline scripts and the in-browser OCR would need exceptions that undo it.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()" },
];

/** Stops other sites from framing Plainly. /embed is left out because partner sites show it in a frame. */
const noFraming = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  headers: () => [
    { source: "/:path*", headers: securityHeaders },
    { source: "/((?!embed$).*)", headers: noFraming },
  ],
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
