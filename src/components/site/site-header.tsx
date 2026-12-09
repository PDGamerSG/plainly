import Link from "next/link";
import { Logo } from "./logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TextSize } from "./text-size";

const links = [
  { href: "/app", label: "Analyze" },
  { href: "/compare", label: "Compare" },
  { href: "/vault", label: "Vault" },
  { href: "/#how", label: "How it works" },
  { href: "/#who", label: "Who it's for" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 text-sm md:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-1.5 whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <TextSize />
          <Link href="/app" className={cn(buttonVariants({ size: "sm" }))}>
            Open a document
          </Link>
        </div>
      </div>
    </header>
  );
}
