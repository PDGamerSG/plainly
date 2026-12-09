import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2 font-display text-xl tracking-tight", className)}
      aria-label="Plainly home"
    >
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <rect x="4" y="2.5" width="16" height="19" rx="2.5" fill="var(--card)" stroke="currentColor" strokeWidth="1.5" />
        <rect x="7" y="7" width="10" height="2.6" rx="1" fill="var(--highlight)" />
        <path d="M7 12.5h10M7 16h6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span>Plainly</span>
    </Link>
  );
}
