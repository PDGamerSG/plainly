import { ImageResponse } from "next/og";
import { Mark } from "@/lib/og/mark";

export const alt = "Plainly: understand any document before you sign or pay";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const chips = [
  { text: "Due Jan 14 · 36 days left", bg: "#18181b", fg: "#ffffff" },
  { text: "Duplicate charge: $2,310", bg: "#b91c1c", fg: "#fff" },
  { text: "Scam check: likely safe", bg: "#f4f4f5", fg: "#18181b" },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#ffffff",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          color: "#18181b",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Mark size={72} />
          <div style={{ fontSize: 44, fontWeight: 600 }}>Plainly</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1.5, display: "flex", flexWrap: "wrap" }}>
            <span>Understand any document&nbsp;</span>
            <span style={{ background: "#fcd779", padding: "0 10px" }}>before you sign or pay.</span>
          </div>
          <div style={{ fontSize: 30, color: "#52525b" }}>
            Bills, leases, contracts, notices and suspicious messages, in plain language.
          </div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {chips.map((c) => (
            <div key={c.text} style={{ background: c.bg, color: c.fg, fontSize: 24, padding: "12px 22px", borderRadius: 999 }}>
              {c.text}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
