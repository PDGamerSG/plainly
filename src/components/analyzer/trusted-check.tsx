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
import { useT, useUiLang } from "@/lib/i18n";

const TC = {
  en: {
    title: "Check with someone you trust",
    desc: "Scammers rush you and tell you to keep it secret. A second opinion from family, a friend or a caseworker stops both. Personal details stay masked.",
    msg: "Message",
    sms: "Text message",
    email: "Email",
    copy: "Copy",
    copied: "Copied. Paste it to anyone you trust.",
    subject: "Can you check this?",
  },
  hi: {
    title: "किसी भरोसेमंद व्यक्ति से पूछें",
    desc: "ठग जल्दबाज़ी करवाते हैं और बात छिपाने को कहते हैं। परिवार, दोस्त या किसी जानकार की राय दोनों को रोकती है। निजी जानकारी छिपी रहती है।",
    msg: "मैसेज",
    sms: "SMS",
    email: "ईमेल",
    copy: "कॉपी",
    copied: "कॉपी हो गया। किसी भरोसेमंद व्यक्ति को भेजें।",
    subject: "क्या आप इसे देख सकते हैं?",
  },
};

/** Send a short summary to someone you trust before paying or replying. */
export function TrustedCheck({ analysis, label, size = "sm" }: { analysis: Analysis; label?: string; size?: "sm" | "lg" }) {
  const t = useT();
  const L = TC[useUiLang()];
  const [open, setOpen] = useState(false);
  const initial = useMemo(() => trustedCheckMessage(analysis), [analysis]);
  const [message, setMessage] = useState(initial);
  const links = shareLinks(message, `${L.subject} ${analysis.title}`);
  const urgent = analysis.scam.verdict !== "likely_safe" || analysis.risks.some((r) => r.severity === "high");

  return (
    <>
      <Button variant={urgent && !label ? "default" : "outline"} size={size} onClick={() => setOpen(true)}>
        <UserCheck aria-hidden /> {label ?? t("r.ask")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{L.title}</DialogTitle>
            <DialogDescription>
              {L.desc}
            </DialogDescription>
          </DialogHeader>
          <Textarea value={message} onChange={(e) => setMessage(e.target.value)} className="min-h-40 text-sm" aria-label={L.msg} />
          <div className="grid grid-cols-2 gap-2">
            <a href={links.whatsapp} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline" }))}>
              <MessageCircle aria-hidden /> WhatsApp
            </a>
            <a href={links.sms} className={cn(buttonVariants({ variant: "outline" }))}>
              <MessageSquareText aria-hidden /> {L.sms}
            </a>
            <a href={links.email} className={cn(buttonVariants({ variant: "outline" }))}>
              <Mail aria-hidden /> {L.email}
            </a>
            <Button
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(message);
                toast.success(L.copied);
              }}
            >
              <Copy aria-hidden /> {L.copy}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
