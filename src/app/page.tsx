import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  FileText,
  HandCoins,
  HeartPulse,
  Landmark,
  Lock,
  MailWarning,
  ScanLine,
  ShieldAlert,
  Home,
  Users,
  Building2,
  HandHeart,
  Calculator,
  PenLine,
  GitCompareArrows,
  Languages,
} from "lucide-react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { HeroDocument } from "@/components/site/hero-document";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const docTypes = [
  { icon: HeartPulse, label: "Medical bills & EOBs", note: "Duplicate charges, out-of-network surprises" },
  { icon: Home, label: "Leases & rentals", note: "Auto-renewals, fees, deposit terms" },
  { icon: HandCoins, label: "Loans & credit offers", note: "Rate jumps, prepayment penalties" },
  { icon: Landmark, label: "Tax & government notices", note: "Response windows, what is being asked" },
  { icon: FileText, label: "Subscriptions & contracts", note: "Cancellation traps, arbitration clauses" },
  { icon: MailWarning, label: "Suspicious messages", note: "Phishing, fake invoices, pressure tactics" },
];

const steps = [
  {
    icon: ScanLine,
    title: "Drop in anything",
    body: "PDFs, phone photos of paper letters, screenshots or pasted text. Text is read on your device, including OCR for photos.",
  },
  {
    icon: Lock,
    title: "Private before it leaves",
    body: "Names, account numbers, card numbers, phone numbers, emails and ID numbers are masked on your device before any AI model sees the text.",
  },
  {
    icon: CalendarClock,
    title: "Get what to do, and by when",
    body: "A plain summary, every deadline and amount with the exact line it came from, risk flags, a scam check and a ready reply letter.",
  },
];

const audiences = [
  {
    icon: Users,
    title: "People and families",
    body: "Anyone who has stared at a bill or contract and signed anyway. Caregivers handling paperwork for a parent.",
  },
  {
    icon: HandHeart,
    title: "Legal aid and nonprofits",
    body: "Caseworkers triage client documents faster and hand clients a clear checklist in their own language.",
  },
  {
    icon: Building2,
    title: "Banks, insurers and utilities",
    body: "Embed the analysis API so customers understand statements before they call support, cutting confusion and complaints.",
  },
];

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-20 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pt-20">
          <div className="space-y-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
              <ShieldAlert className="size-3.5 text-primary" aria-hidden />
              Personal data is masked on your device first
            </p>
            <h1 className="font-serif text-5xl leading-[1.02] tracking-tight text-balance sm:text-6xl">
              Read the fine print. <span className="mark">Plainly.</span>
            </h1>
            <p className="max-w-xl text-lg text-pretty text-muted-foreground">
              Bills, leases, medical statements, government letters and that message asking you to
              &ldquo;verify your account&rdquo;. Plainly tells you what it means, what you owe, what is
              due when, what looks wrong, and writes the reply.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/app" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
                Analyze a document <ArrowRight aria-hidden />
              </Link>
              <Link
                href="/app?sample=medical-bill"
                className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-5")}
              >
                Try a sample medical bill
              </Link>
            </div>
            <p className="text-sm text-muted-foreground">
              Free. No account. Works without an AI key using the built-in rules engine.
            </p>
          </div>
          <HeroDocument />
        </section>

        {/* Problem */}
        <section className="border-y border-border/70 bg-card/60">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-3">
            <div className="md:col-span-1">
              <p className="font-serif text-6xl tracking-tight">$12.5B</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Fraud losses reported by US consumers in 2024, up 25% on the year before, according to
                the Federal Trade Commission. Experts expect the true figure is far higher.
              </p>
            </div>
            <div className="space-y-4 md:col-span-2">
              <h2 className="font-serif text-3xl tracking-tight text-balance">
                Paperwork is where people lose money quietly.
              </h2>
              <p className="text-muted-foreground text-pretty">
                Not only to scams. To billing errors nobody checked, auto-renewals nobody noticed, late
                fees from deadlines buried on page three, and appeals that were never filed because the
                letter was impossible to read. The people hit hardest are the ones with the least time,
                the least legal help, and often a different first language.
              </p>
              <p className="text-muted-foreground text-pretty">
                Plainly gives everyone the friend who reads contracts for a living.
              </p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 className="font-serif text-4xl tracking-tight">How it works</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
                    <s.icon className="size-4.5" aria-hidden />
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-medium">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground text-pretty">{s.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-16 grid gap-10 md:grid-cols-[1fr_1.4fr]">
            <div className="space-y-3">
              <h3 className="font-serif text-2xl tracking-tight">What it reads</h3>
              <p className="text-muted-foreground">
                Every finding points to the exact sentence it came from, so you can check it yourself.
              </p>
              <ul className="space-y-2 pt-2 text-sm">
                <li className="flex gap-2"><Calculator className="mt-0.5 size-4 text-primary" aria-hidden /> Money math checked, with Wolfram|Alpha when connected</li>
                <li className="flex gap-2"><CalendarClock className="mt-0.5 size-4 text-primary" aria-hidden /> Deadlines exported straight to your calendar</li>
                <li className="flex gap-2"><PenLine className="mt-0.5 size-4 text-primary" aria-hidden /> Dispute, appeal and cancellation letters drafted for you</li>
                <li className="flex gap-2"><GitCompareArrows className="mt-0.5 size-4 text-primary" aria-hidden /> <span><Link href="/compare" className="underline-offset-2 hover:underline">Compare an old and new version</Link> and see what got worse</span></li>
                <li className="flex gap-2"><Languages className="mt-0.5 size-4 text-primary" aria-hidden /> Explained in 12 languages, read aloud and voice questions in 10 Indian languages</li>
                <li className="flex gap-2"><Users className="mt-0.5 size-4 text-primary" aria-hidden /> Scam links and numbers checked against reports from other people</li>
              </ul>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {docTypes.map((d) => (
                <li key={d.label} className="flex gap-3 rounded-lg border border-border bg-card p-4">
                  <d.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <p className="font-medium">{d.label}</p>
                    <p className="text-sm text-muted-foreground">{d.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Audiences */}
        <section id="who" className="scroll-mt-20 border-t border-border/70 bg-secondary/50">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="font-serif text-4xl tracking-tight">Who it&apos;s for</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {audiences.map((a) => (
                <div key={a.title} className="space-y-3">
                  <a.icon className="size-6 text-primary" aria-hidden />
                  <h3 className="text-lg font-medium">{a.title}</h3>
                  <p className="text-sm text-muted-foreground text-pretty">{a.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-xl border border-border bg-card p-6 sm:p-8">
              <div>
                <p className="font-serif text-2xl tracking-tight">Have a document open right now?</p>
                <p className="mt-1 text-muted-foreground">It takes about ten seconds.</p>
              </div>
              <Link href="/app" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
                Analyze it <ArrowRight aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
