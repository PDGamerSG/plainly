import { describe, expect, it } from "vitest";
import { readability } from "@/lib/readability";
import { getSample } from "@/lib/samples";

describe("readability", () => {
  it("rates legal text harder than a plain summary", () => {
    const lease = readability(getSample("lease")!.text)!;
    const plain = readability("You owe money. Pay it by next month. Ask for a bill first. Call them if you are not sure. Keep a copy.")!;
    expect(lease.grade).toBeGreaterThan(plain.grade + 4);
    expect(plain.grade).toBeLessThan(6);
  });
  it("skips non-English text", () => {
    expect(readability("आपको यह बिल 14 जनवरी तक भरना है। पहले विस्तृत बिल माँगें और दोहरे शुल्क पर सवाल करें।")).toBeNull();
  });
});
