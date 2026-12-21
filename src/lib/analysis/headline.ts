import type { Analysis, Deadline, MoneyItem } from "./types";

/**
 * The one amount a document asks for. The engine marks a single item as "due".
 * Reports saved by earlier versions can hold several, and those keep the
 * largest, which is what they have always shown.
 */
export function amountDue(a: Pick<Analysis, "money">): MoneyItem | undefined {
  const due = a.money.filter((m) => m.kind === "due" && m.currency !== "%");
  return due.length ? due.reduce((x, y) => (y.amount > x.amount ? y : x)) : undefined;
}

/** The next date to act on: the first important one from today, else the first of any kind. */
export function nextDeadline(a: Pick<Analysis, "deadlines">, today: string): Deadline | undefined {
  const upcoming = a.deadlines.filter((d) => d.date >= today).sort((x, y) => x.date.localeCompare(y.date));
  return upcoming.find((d) => d.severity === "high") ?? upcoming[0];
}
