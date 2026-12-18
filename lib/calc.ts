import type { Invoice, InvoiceTotals, LineItem } from "@/lib/types";

export function lineAmount(item: LineItem): number {
  const qty = Number.isFinite(item.quantity) ? item.quantity : 0;
  const price = Number.isFinite(item.unitPrice) ? item.unitPrice : 0;
  return roundMoney(qty * price);
}

export function computeTotals(
  lineItems: LineItem[],
  taxRate: number,
  discountRate: number,
): InvoiceTotals {
  const subtotal = roundMoney(
    lineItems.reduce((sum, item) => sum + lineAmount(item), 0),
  );
  const discount = roundMoney(subtotal * clampRate(discountRate));
  const taxable = roundMoney(Math.max(0, subtotal - discount));
  const tax = roundMoney(taxable * clampRate(taxRate));
  const total = roundMoney(taxable + tax);
  return { subtotal, discount, taxable, tax, total };
}

export function invoiceTotals(invoice: Pick<Invoice, "lineItems" | "taxRate" | "discountRate">): InvoiceTotals {
  return computeTotals(invoice.lineItems, invoice.taxRate, invoice.discountRate);
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function nextInvoiceNumber(existing: string[]): string {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  let max = 0;
  for (const number of existing) {
    if (!number.startsWith(prefix)) continue;
    const n = Number(number.slice(prefix.length));
    if (Number.isFinite(n) && n > max) max = n;
  }
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

function clampRate(rate: number): number {
  if (!Number.isFinite(rate) || rate < 0) return 0;
  return Math.min(rate, 1);
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
