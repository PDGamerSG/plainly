import type { Deadline } from "@/lib/analysis/types";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const compact = (iso: string) => iso.replace(/-/g, "");

function nextDay(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** All-day events with a reminder a few days before, or at 9am on the day when that has already passed. */
export function buildIcs(events: { deadline: Deadline; docTitle: string }[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Plainly//Deadlines//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const { deadline: d, docTitle } of events) {
    const remind = d.severity === "high" ? 5 : 2;
    const daysLeft = (Date.parse(`${d.date}T00:00:00Z`) - now.getTime()) / 86_400_000;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${compact(d.date)}-${d.id}-${Math.abs(hash(docTitle + d.label))}@plainly`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(d.date)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(d.date))}`,
      `SUMMARY:${esc(`${d.label.replace(/ \(.*\)$/, "")}: ${docTitle}`)}`,
      `DESCRIPTION:${esc(`From your document: "${d.evidence.quote}"\n\nAdded by Plainly.`)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(d.label)}`,
      daysLeft > remind ? `TRIGGER:-P${remind}D` : "TRIGGER:PT9H",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

export function googleCalendarUrl(d: Deadline, docTitle: string): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `${d.label.replace(/ \(.*\)$/, "")}: ${docTitle}`,
    dates: `${compact(d.date)}/${compact(nextDay(d.date))}`,
    details: `From your document: "${d.evidence.quote}"`,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
