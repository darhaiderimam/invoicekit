import { nextInvoiceNumber } from "@/lib/calc";
import { addDaysISO, todayISO, uid } from "@/lib/ids";
import type { Client, Invoice, TemplateId } from "@/lib/types";

export function createBlankInvoice(
  existingNumbers: string[],
  client: Client,
  templateId: TemplateId = "agency",
): Invoice {
  const issue = todayISO();
  return {
    id: uid("inv"),
    number: nextInvoiceNumber(existingNumbers),
    status: "draft",
    templateId,
    currency: "USD",
    issueDate: issue,
    dueDate: addDaysISO(14, issue),
    clientId: client.id,
    clientSnapshot: {
      name: client.name,
      email: client.email,
      company: client.company,
      address: client.address,
    },
    lineItems: [
      {
        id: uid("li"),
        description: "",
        quantity: 1,
        unitPrice: 0,
      },
    ],
    taxRate: 0.08,
    discountRate: 0,
    notes: "",
    paymentTerms: "Net 14",
    recurring: "none",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function duplicateInvoice(source: Invoice, existingNumbers: string[]): Invoice {
  const now = new Date().toISOString();
  return {
    ...source,
    id: uid("inv"),
    number: nextInvoiceNumber(existingNumbers),
    status: "draft",
    lineItems: source.lineItems.map((item) => ({ ...item, id: uid("li") })),
    createdAt: now,
    updatedAt: now,
  };
}

export function snapshotClient(client: Client): Invoice["clientSnapshot"] {
  return {
    name: client.name,
    email: client.email,
    company: client.company,
    address: client.address,
  };
}
