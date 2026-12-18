export type InvoiceStatus = "draft" | "sent" | "paid" | "void";

export type TemplateId = "classic" | "modern" | "minimal" | "agency";

export interface CompanyProfile {
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  taxId: string;
  logoText: string;
  accentColor: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  company: string;
  address: string;
  notes: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  number: string;
  status: InvoiceStatus;
  templateId: TemplateId;
  currency: string;
  issueDate: string;
  dueDate: string;
  clientId: string;
  clientSnapshot: Omit<Client, "id" | "notes">;
  lineItems: LineItem[];
  taxRate: number;
  discountRate: number;
  notes: string;
  paymentTerms: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceTotals {
  subtotal: number;
  discount: number;
  taxable: number;
  tax: number;
  total: number;
}

export interface AppState {
  company: CompanyProfile;
  clients: Client[];
  invoices: Invoice[];
}

export const TEMPLATE_META: Record<
  TemplateId,
  { label: string; blurb: string }
> = {
  classic: {
    label: "Classic",
    blurb: "Serif header, ruled table — traditional agency invoice.",
  },
  modern: {
    label: "Modern",
    blurb: "Bold sidebar accent, dense type — SaaS / product work.",
  },
  minimal: {
    label: "Minimal",
    blurb: "Whitespace-first, thin rules — boutique studios.",
  },
  agency: {
    label: "Agency",
    blurb: "Stacked brand block + status chip — HYDAR-style delivery.",
  },
};

export const CURRENCIES = ["USD", "EUR", "GBP", "AED", "PKR", "CAD", "AUD"] as const;
