import { describe, expect, it } from "vitest";
import { computeTotals, formatMoney, nextInvoiceNumber } from "@/lib/calc";
import { createBlankInvoice, duplicateInvoice } from "@/lib/invoiceFactory";
import { sampleClients } from "@/lib/sample";

describe("computeTotals", () => {
  it("applies discount then tax", () => {
    const totals = computeTotals(
      [
        { id: "1", description: "A", quantity: 2, unitPrice: 100 },
        { id: "2", description: "B", quantity: 1, unitPrice: 50 },
      ],
      0.1,
      0.2,
    );
    // subtotal 250, discount 50, taxable 200, tax 20, total 220
    expect(totals.subtotal).toBe(250);
    expect(totals.discount).toBe(50);
    expect(totals.taxable).toBe(200);
    expect(totals.tax).toBe(20);
    expect(totals.total).toBe(220);
  });
});

describe("nextInvoiceNumber", () => {
  it("increments within the year prefix", () => {
    const year = new Date().getFullYear();
    expect(nextInvoiceNumber([`INV-${year}-002`])).toBe(`INV-${year}-003`);
  });
});

describe("formatMoney", () => {
  it("formats USD", () => {
    expect(formatMoney(12.5, "USD")).toContain("12.50");
  });
});

describe("invoiceFactory", () => {
  it("creates and duplicates invoices", () => {
    const client = sampleClients()[0]!;
    const first = createBlankInvoice([], client, "classic");
    expect(first.templateId).toBe("classic");
    expect(first.lineItems).toHaveLength(1);
    const copy = duplicateInvoice(first, [first.number]);
    expect(copy.id).not.toBe(first.id);
    expect(copy.number).not.toBe(first.number);
    expect(copy.status).toBe("draft");
  });
});
