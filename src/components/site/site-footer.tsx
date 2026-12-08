import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border/70 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-sm text-muted-foreground">
            Plainly explains documents. It is not a lawyer, doctor or financial adviser. For
            decisions with serious consequences, check with a qualified professional.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium">Product</p>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link className="hover:text-foreground" href="/app">Analyze a document</Link></li>
            <li><Link className="hover:text-foreground" href="/vault">Deadline vault</Link></li>
            <li><Link className="hover:text-foreground" href="/developers">API for teams</Link></li>
          </ul>
        </div>
        <div className="space-y-2">
          <p className="font-medium">Trust</p>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link className="hover:text-foreground" href="/privacy">How your data is handled</Link></li>
            <li><a className="hover:text-foreground" href="https://github.com/PDGamerSG/plainly">Source code</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
