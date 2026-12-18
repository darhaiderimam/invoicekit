import type { CompanyProfile, Invoice } from "@/lib/types";
import { invoiceTotals } from "@/lib/calc";

export interface TemplateProps {
  invoice: Invoice;
  company: CompanyProfile;
}

export function useTemplateModel({ invoice, company }: TemplateProps) {
  const totals = invoiceTotals(invoice);
  return { invoice, company, totals };
}
