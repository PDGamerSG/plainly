import { describe, expect, it } from "vitest";
import { packItems, unpackItems } from "@/lib/client/auto-translate";

describe("auto-translate packing", () => {
  it("round-trips numbered items, including Devanagari numbers", () => {
    const packed = packItems(["First  item.", "Second\nitem."]);
    expect(packed).toBe("1. First item.\n2. Second item.");
    expect(unpackItems("१. पहली बात।\n२. दूसरी बात।", 2)).toEqual(["पहली बात।", "दूसरी बात।"]);
  });
  it("gives up when numbering is lost", () => {
    expect(unpackItems("पहली बात। दूसरी बात।", 2)).toBeNull();
    expect(unpackItems("1. केवल एक", 2)).toBeNull();
  });
});
