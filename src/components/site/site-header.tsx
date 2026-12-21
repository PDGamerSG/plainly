"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LangSwitch } from "./controls";
import { TextSize } from "./text-size";
import { useT, type MsgKey } from "@/lib/i18n";

const links: { href: string; key: MsgKey }[] = [
  { href: "/dashboard", key: "nav.overview" },
  { href: "/app", key: "nav.analyze" },
  { href: "/compare", key: "nav.compare" },
  { href: "/scams", key: "nav.scams" },
  { href: "/practice", key: "nav.practice" },
  { href: "/guides", key: "nav.guides" },
  { href: "/vault", key: "nav.vault" },
];

/** Pages with the app sidebar, which already carries the navigation on large screens. */
const APP_ROUTES = ["/app", "/dashboard", "/report", "/vault", "/compare", "/scams", "/practice", "/guides"];

/** The current path is runtime data, so it is read inside Suspense; the fallback is the same header without route-aware bits. */
export function SiteHeader() {
  return (
    <Suspense fallback={<HeaderBody pathname="" />}>
      <HeaderWithPath />
    </Suspense>
  );
}

function HeaderWithPath() {
  return <HeaderBody pathname={usePathname()} />;
}

function HeaderBody({ pathname }: { pathname: string }) {
  const t = useT();
  const inApp = APP_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
  const [menu, setMenu] = useState(false);
  return (
    <header className="@container sticky top-0 z-40 print:hidden border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className={cn("mx-auto flex h-14 items-center justify-between gap-3 px-4 sm:px-6", inApp ? "max-w-[1500px]" : "max-w-6xl")}>
        <Logo />
        <nav className={cn("hidden items-center gap-1 text-sm", !inApp && "@5xl:flex")} aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-1.5 whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {t(l.key)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <LangSwitch />
          <TextSize className="hidden sm:inline-flex" />
          <Link href="/app" className={cn(buttonVariants({ size: "sm" }), "hidden whitespace-nowrap min-[420px]:inline-flex")}>
            {t("nav.open")}
          </Link>
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            aria-controls="mobile-menu"
            aria-label="Menu"
            className="grid size-9 place-items-center rounded-lg border border-border bg-background text-foreground @5xl:hidden"
          >
            {menu ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>
      {menu && (
        <nav id="mobile-menu" aria-label="Main" className="border-t border-border bg-background px-4 pt-2 pb-4 @5xl:hidden">
          <ul className="grid gap-1">
            {[{ href: "/app", key: "nav.open" as MsgKey }, ...links.filter((x) => x.href !== "/app")].map((l) => (
              <li key={l.href + l.key}>
                <Link
                  href={l.href}
                  onClick={() => setMenu(false)}
                  aria-current={pathname === l.href ? "page" : undefined}
                  className={cn(
                    "block rounded-lg px-3 py-2.5 text-base",
                    pathname === l.href ? "bg-brand/10 font-medium text-brand" : "text-foreground hover:bg-muted",
                  )}
                >
                  {t(l.key)}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3 sm:hidden">
            <span className="text-sm text-muted-foreground">Aa</span>
            <TextSize />
          </div>
        </nav>
      )}
    </header>
  );
}
