import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";

export function ProsePage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 text-lg text-muted-foreground text-pretty">{intro}</p>
          <div className="mt-10 space-y-8 text-[15px] leading-relaxed [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_h2]:font-display [&_h2]:text-2xl [&_h2]:tracking-tight [&_li]:ml-5 [&_li]:list-disc [&_p]:text-pretty [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-border [&_pre]:bg-card [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-[12.5px] [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_section]:space-y-3 [&_ul]:space-y-1.5">
            {children}
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
