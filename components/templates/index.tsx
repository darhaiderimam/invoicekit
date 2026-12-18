import { AgencyTemplate } from "@/components/templates/AgencyTemplate";
import { ClassicTemplate } from "@/components/templates/ClassicTemplate";
import { MinimalTemplate } from "@/components/templates/MinimalTemplate";
import { ModernTemplate } from "@/components/templates/ModernTemplate";
import type { CompanyProfile, Invoice, TemplateId } from "@/lib/types";

const MAP = {
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
  agency: AgencyTemplate,
} as const;

export function InvoiceTemplateView({
  invoice,
  company,
}: {
  invoice: Invoice;
  company: CompanyProfile;
}) {
  const Template = MAP[invoice.templateId as TemplateId] ?? ClassicTemplate;
  return <Template invoice={invoice} company={company} />;
}
