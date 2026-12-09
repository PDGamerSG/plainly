import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Workspace } from "@/components/analyzer/workspace";

export const metadata: Metadata = { title: "Explain with Plainly", robots: { index: false } };

/** Chrome-free analyzer for the embeddable widget (see /embed.js). */
export default function EmbedPage() {
  return (
    <main className="flex min-h-full flex-1 flex-col">
      <Suspense fallback={<div className="flex-1" />}>
        <Workspace embedded />
      </Suspense>
      <p className="px-4 pb-4 text-center text-xs text-muted-foreground">
        Explained by{" "}
        <Link href="/" target="_blank" className="underline-offset-2 hover:underline">
          Plainly
        </Link>
        . Personal details are masked in your browser first. Not legal, medical or financial advice.
      </p>
    </main>
  );
}
