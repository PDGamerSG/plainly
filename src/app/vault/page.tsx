import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { AppShell } from "@/components/app-shell/app-sidebar";
import { SiteFooter } from "@/components/site/site-footer";
import { VaultView } from "@/components/vault/vault-view";

export const metadata: Metadata = { title: "Vault" };

export default function VaultPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <AppShell>
          <Suspense fallback={<div className="flex-1" />}>
            <VaultView />
          </Suspense>
        </AppShell>
      </main>
      <SiteFooter />
    </>
  );
}
