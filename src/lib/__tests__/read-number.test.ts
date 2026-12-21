import { expect, it } from "vitest";
import { readNumber } from "@/lib/read-number";

it.each([
  ["24.99%", 24.99], ["$3,768.00", 3768], ["$38k", 38000], ["0", 0], ["₹ 1,20,000", 120000], ["2 lakh", 200000], ["38000 per year", 38000],
])("reads %s", (typed, n) => expect(readNumber(typed)).toBe(n));

it.each(["", "abc", "1.2.3"])("has no answer for %s", (typed) => expect(readNumber(typed)).toBeNull());
