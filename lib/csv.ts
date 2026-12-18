import { uid } from "@/lib/ids";
import type { LineItem } from "@/lib/types";

/**
 * Parse CSV rows into line items.
 * Accepts headers like description,quantity,unitPrice (case-insensitive)
 * or positional: description, qty, price.
 */
export function parseLineItemsCsv(text: string): LineItem[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const rows = lines.map(splitCsvLine);
  let start = 0;
  let descIdx = 0;
  let qtyIdx = 1;
  let priceIdx = 2;

  const header = rows[0]!.map((c) => c.toLowerCase().replace(/\s+/g, ""));
  const looksLikeHeader =
    header.some((h) => h.includes("desc") || h === "item" || h === "description") ||
    header.some((h) => h.includes("qty") || h.includes("quantity")) ||
    header.some((h) => h.includes("price") || h.includes("rate") || h.includes("amount"));

  if (looksLikeHeader) {
    start = 1;
    descIdx = Math.max(
      0,
      header.findIndex((h) => h.includes("desc") || h === "item" || h === "description"),
    );
    const q = header.findIndex((h) => h.includes("qty") || h.includes("quantity"));
    const p = header.findIndex(
      (h) => h.includes("unitprice") || h.includes("price") || h.includes("rate"),
    );
    qtyIdx = q >= 0 ? q : 1;
    priceIdx = p >= 0 ? p : 2;
  }

  const items: LineItem[] = [];
  for (let i = start; i < rows.length; i += 1) {
    const cols = rows[i]!;
    const description = (cols[descIdx] ?? "").trim();
    if (!description) continue;
    const quantity = Number(String(cols[qtyIdx] ?? "1").replace(/,/g, "")) || 0;
    const unitPrice = Number(String(cols[priceIdx] ?? "0").replace(/[$,]/g, "")) || 0;
    items.push({
      id: uid("li"),
      description,
      quantity,
      unitPrice,
    });
  }
  return items;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}
