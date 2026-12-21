import Link from "next/link";
import { ProsePage } from "@/components/site/prose-page";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <ProsePage title="This page isn't here" intro="The link may be old, or part of it may be missing. Reports live only in the browser that made them, so a report link does not open on another device.">
      <p className="flex flex-wrap gap-3">
        <Link href="/app" className={buttonVariants({ size: "lg" })}>
          Check a document
        </Link>
        <Link href="/" className={buttonVariants({ size: "lg", variant: "outline" })}>
          Go to the home page
        </Link>
      </p>
    </ProsePage>
  );
}
