import type { CompanyProfile, Invoice, SharePayload } from "@/lib/types";

/** Drop heavy fields so share URLs stay short enough for Web Share / OS sheets. */
export function slimForShare(
  invoice: Invoice,
  company: CompanyProfile,
): SharePayload {
  return {
    v: 1,
    invoice: {
      ...invoice,
      notes: invoice.notes.slice(0, 280),
    },
    company: {
      ...company,
      // Data-URL logos blow past OS share / mailto URL limits.
      logoDataUrl: "",
      address: company.address.slice(0, 200),
    },
  };
}

export function encodeSharePayload(
  invoice: Invoice,
  company: CompanyProfile,
): string {
  const payload = slimForShare(invoice, company);
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSharePayload(token: string): SharePayload | null {
  try {
    const padded = token.replace(/-/g, "+").replace(/_/g, "/");
    const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
    const binary = atob(padded + pad);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as SharePayload;
    if (parsed?.v !== 1 || !parsed.invoice || !parsed.company) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildShareUrl(invoice: Invoice, company: CompanyProfile): string {
  const token = encodeSharePayload(invoice, company);
  if (typeof window === "undefined") return `/i/${invoice.id}?p=${token}`;
  return `${window.location.origin}/i/${invoice.id}?p=${token}`;
}
