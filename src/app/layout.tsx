import type { Metadata, Viewport } from "next";
import { Geist_Mono, Onest } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import Script from "next/script";
import { BOOT_SCRIPT } from "@/lib/boot-scripts";
import { ServiceWorker } from "@/components/site/service-worker";
import "./globals.css";

const onest = Onest({ variable: "--font-onest", subsets: ["latin", "cyrillic"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://plainly.pallabdas.me"),
  title: {
    default: "Plainly: understand any document before you sign or pay",
    template: "%s · Plainly",
  },
  description:
    "Plainly turns bills, contracts, medical statements, official notices and suspicious messages into plain language, deadlines, money owed, risk flags and ready-to-send replies.",
  applicationName: "Plainly",
  openGraph: {
    title: "Plainly",
    description:
      "Understand any document before you sign or pay. Plain language, deadlines, money, risks and scam checks in seconds.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Plainly", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${onest.variable} ${geistMono.variable} h-full antialiased`}
      style={{ colorScheme: "light" }}
    >
      <body className="min-h-full flex flex-col">
        <Script id="plainly-boot" strategy="beforeInteractive">
          {BOOT_SCRIPT}
        </Script>
        {children}
        <Toaster position="bottom-right" />
        <ServiceWorker />
      </body>
    </html>
  );
}
