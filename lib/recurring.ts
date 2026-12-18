import { nextInvoiceNumber } from "@/lib/calc";
import { uid } from "@/lib/ids";
import type { Invoice, RecurringInterval } from "@/lib/types";

export function addInterval(isoDate: string, interval: RecurringInterval): string {
  if (interval === "none") return isoDate;
  const d = new Date(`${isoDate}T12:00:00`);
  if (interval === "monthly") d.setMonth(d.getMonth() + 1);
  if (interval === "quarterly") d.setMonth(d.getMonth() + 3);
  if (interval === "yearly") d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

/** Create the next period invoice from a recurring source. */
export function generateNextPeriod(
  source: Invoice,
  existingNumbers: string[],
): Invoice {
  const interval = source.recurring === "none" ? "monthly" : source.recurring;
  const now = new Date().toISOString();
  return {
    ...source,
    id: uid("inv"),
    number: nextInvoiceNumber(existingNumbers),
    status: "draft",
    issueDate: addInterval(source.issueDate, interval),
    dueDate: addInterval(source.dueDate, interval),
    recurring: interval,
    lineItems: source.lineItems.map((item) => ({ ...item, id: uid("li") })),
    notes: source.notes,
    createdAt: now,
    updatedAt: now,
  };
}
