"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** One titled card in the full report. Its id is the anchor the section nav links to. */
export function ReportSection({
  id,
  title,
  icon: Icon,
  count,
  tone,
  children,
  className,
}: {
  id: string;
  title: string;
  icon: LucideIcon;
  count?: number;
  tone?: "alert";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("scroll-mt-32 rounded-2xl border border-border bg-card p-5 sm:p-6 print:break-inside-avoid print:border-0 print:p-0", className)}>
      <h2 id={`${id}-title`} className="mb-4 flex items-center gap-2.5 font-serif text-2xl tracking-tight">
        <span className={cn("grid size-8 place-items-center rounded-lg", tone === "alert" ? "bg-risk-high/10 text-risk-high" : "bg-primary/10 text-primary")}>
          <Icon className="size-4" aria-hidden />
        </span>
        {title}
        {count !== undefined && count > 0 && (
          <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs font-normal text-muted-foreground">{count}</span>
        )}
      </h2>
      {children}
    </section>
  );
}

export interface NavItem {
  id: string;
  label: string;
  count?: number;
  alert?: boolean;
}

/**
 * The visible element with this id. Next keeps recently visited pages
 * mounted but hidden, so an earlier report can share the same section ids.
 */
export function visibleById(id: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[id="${CSS.escape(id)}"]`);
  for (const el of all) if (el.offsetParent !== null || el.getClientRects().length) return el;
  return null;
}

/** Scroll to a section without relying on the browser's #hash lookup. */
export function jumpTo(e: React.MouseEvent, id: string) {
  const el = visibleById(id);
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
}

/** Id of the section currently being read, shared by every navigator on the page. */
export function useActiveSection(ids: string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join(",");
  useEffect(() => {
    const els = key
      .split(",")
      .map((id) => visibleById(id))
      .filter((x): x is HTMLElement => Boolean(x));
    if (!els.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-140px 0px -60% 0px" },
    );
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [key]);
  return active;
}

/** Sticky pill bar that jumps to each section and highlights the one being read. */
export function SectionNav({ items, className }: { items: NavItem[]; className?: string }) {
  const active = useActiveSection(items.map((i) => i.id));

  useEffect(() => {
    // Scroll only the pill row. scrollIntoView would also scroll the page and cancel a jump in progress.
    const pill = active ? visibleById(`nav-${active}`) : null;
    const row = pill?.closest("ul");
    if (pill && row) row.scrollTo({ left: pill.offsetLeft - row.clientWidth / 2 + pill.clientWidth / 2, behavior: "smooth" });
  }, [active]);

  return (
    <nav aria-label="Report sections" className={cn("sticky top-14 z-30 -mx-4 border-b border-border/70 bg-background/90 px-4 py-2 backdrop-blur print:hidden sm:-mx-6 sm:px-6", className)}>
      <ul className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
        {items.map((i) => (
          <li key={i.id} className="shrink-0">
            <a
              id={`nav-${i.id}`}
              href={`#${i.id}`}
              onClick={(e) => jumpTo(e, i.id)}
              aria-current={active === i.id ? "true" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm whitespace-nowrap transition-colors",
                active === i.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {i.alert && <span className={cn("size-1.5 rounded-full", active === i.id ? "bg-primary-foreground" : "bg-risk-high")} aria-hidden />}
              {i.label}
              {i.count !== undefined && i.count > 0 && (
                <span className={cn("font-mono text-[11px]", active === i.id ? "text-primary-foreground/80" : "text-muted-foreground")}>{i.count}</span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
