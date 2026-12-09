"use client";

import { useMemo, useState } from "react";
import { Copy, Mail, MessageCircle, MessageSquareText, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Analysis } from "@/lib/analysis";
import { shareLinks, trustedCheckMessage } from "@/lib/share";
import { useT } from "@/lib/i18n";

/** Send a short summary to someone you trust before paying or replying. */
export function TrustedCheck({ analysis }: { analysis: Analysis }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const initial = useMemo(() => trustedCheckMessage(analysis), [analysis]);
  const [message, setMessage] = useState(initial);
  const links = shareLinks(message, `Can you check this? ${analysis.title}`);
  const urgent = analysis.scam.verdict !== "likely_safe" || analysis.risks.some((r) => r.severity === "high");

  return (
    <>
      <Button variant={urgent ? "default" : "outline"} size="sm" onClick={() => setOpen(true)}>
        <UserCheck aria-hidden /> {t("r.ask")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Check with someone you trust</DialogTitle>
            <DialogDescription>
              Scammers rush you and tell you to keep it secret. A second opinion from family, a friend or a caseworker stops both. Personal
              details stay masked.
            </DialogDescription>
          </DialogHeader>
          <Textarea value={message} onChange={(e) => setMessage(e.target.value)} className="min-h-40 text-sm" aria-label="Message" />
          <div className="grid grid-cols-2 gap-2">
            <a href={links.whatsapp} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline" }))}>
              <MessageCircle aria-hidden /> WhatsApp
            </a>
            <a href={links.sms} className={cn(buttonVariants({ variant: "outline" }))}>
              <MessageSquareText aria-hidden /> Text message
            </a>
            <a href={links.email} className={cn(buttonVariants({ variant: "outline" }))}>
              <Mail aria-hidden /> Email
            </a>
            <Button
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(message);
                toast.success("Copied. Paste it to anyone you trust.");
              }}
            >
              <Copy aria-hidden /> Copy
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
