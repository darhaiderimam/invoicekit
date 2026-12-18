import { describe, expect, it } from "vitest";
import { parseLineItemsCsv } from "@/lib/csv";
import { createBlankInvoice } from "@/lib/invoiceFactory";
import { addInterval, generateNextPeriod } from "@/lib/recurring";
import { sampleClients, DEFAULT_COMPANY } from "@/lib/sample";
import {
  decodeSharePayload,
  encodeSharePayload,
} from "@/lib/share";

describe("parseLineItemsCsv", () => {
  it("parses headered CSV", () => {
    const items = parseLineItemsCsv(
      "description,quantity,unitPrice\nRetainer,1,2500\nAds,2,400",
    );
    expect(items).toHaveLength(2);
    expect(items[0]!.description).toBe("Retainer");
    expect(items[0]!.quantity).toBe(1);
    expect(items[0]!.unitPrice).toBe(2500);
    expect(items[1]!.unitPrice).toBe(400);
  });

  it("parses positional rows", () => {
    const items = parseLineItemsCsv("Design sprint,3,900");
    expect(items).toHaveLength(1);
    expect(items[0]!.quantity).toBe(3);
    expect(items[0]!.unitPrice).toBe(900);
  });
});

describe("recurring", () => {
  it("adds monthly interval", () => {
    expect(addInterval("2026-01-15", "monthly")).toBe("2026-02-15");
  });

  it("generates next period draft", () => {
    const client = sampleClients()[0]!;
    const source = {
      ...createBlankInvoice([], client),
      recurring: "monthly" as const,
      issueDate: "2026-03-01",
      dueDate: "2026-03-15",
    };
    const next = generateNextPeriod(source, [source.number]);
    expect(next.id).not.toBe(source.id);
    expect(next.status).toBe("draft");
    expect(next.issueDate).toBe("2026-04-01");
    expect(next.dueDate).toBe("2026-04-15");
    expect(next.recurring).toBe("monthly");
  });
});

describe("share payload", () => {
  it("round-trips encode/decode", () => {
    const client = sampleClients()[0]!;
    const invoice = createBlankInvoice([], client, "agency");
    const token = encodeSharePayload(invoice, DEFAULT_COMPANY);
    const decoded = decodeSharePayload(token);
    expect(decoded?.v).toBe(1);
    expect(decoded?.invoice.number).toBe(invoice.number);
    expect(decoded?.company.name).toBe(DEFAULT_COMPANY.name);
  });
});
