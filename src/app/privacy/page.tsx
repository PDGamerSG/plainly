import type { Metadata } from "next";
import { PrivacyContent } from "@/components/site/privacy-content";

export const metadata: Metadata = { title: "How your data is handled" };

export default function PrivacyPage() {
  return <PrivacyContent />;
}
