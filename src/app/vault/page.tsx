import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell/app-sidebar";
import { VaultView } from "@/components/vault/vault-view";

export const metadata: Metadata = { title: "Vault" };

export default function VaultPage() {
  return (
    <>
      <div className="flex flex-1 flex-col">
        <AppShell>
          <Suspense fallback={<div className="flex-1" />}>
            <VaultView />
          </Suspense>
        </AppShell>
      </div>
    </>
  );
}
