import { addDaysISO, todayISO, uid } from "@/lib/ids";
import type { AppState, Client, CompanyProfile, Invoice } from "@/lib/types";

export const DEFAULT_COMPANY: CompanyProfile = {
  name: "HYDAR Studio",
  email: "billing@hydar.co",
  phone: "+1 (415) 555-0142",
  website: "https://hydar.co",
  address: "120 Market Street\nSuite 400\nSan Francisco, CA 94105",
  taxId: "TAX-HYD-8821",
  logoText: "HYDAR",
  accentColor: "#0f766e",
  logoDataUrl: "",
};

export function sampleClients(): Client[] {
  return [
    {
      id: "cli_acme",
      name: "Alex Rivera",
      email: "alex@acmeco.com",
      company: "Acme Commerce",
      address: "88 Harbor Ave\nAustin, TX 78701",
      notes: "Net 15 preferred",
    },
    {
      id: "cli_north",
      name: "Sam Chen",
      email: "sam@northwind.io",
      company: "Northwind Labs",
      address: "14 King St W\nToronto, ON M5H 1A1",
      notes: "Retainer + rush fees",
    },
  ];
}

export function sampleInvoices(clients: Client[]): Invoice[] {
  const acme = clients[0]!;
  const north = clients[1]!;
  const issue = todayISO();
  return [
    {
      id: "inv_demo_1",
      number: `INV-${new Date().getFullYear()}-001`,
      status: "sent",
      templateId: "agency",
      currency: "USD",
      issueDate: issue,
      dueDate: addDaysISO(15, issue),
      clientId: acme.id,
      clientSnapshot: {
        name: acme.name,
        email: acme.email,
        company: acme.company,
        address: acme.address,
      },
      lineItems: [
        {
          id: uid("li"),
          description: "Brand campaign creative package (Q1)",
          quantity: 1,
          unitPrice: 4200,
        },
        {
          id: uid("li"),
          description: "Paid social ad variants (15 assets)",
          quantity: 15,
          unitPrice: 85,
        },
        {
          id: uid("li"),
          description: "Landing page design + handoff",
          quantity: 1,
          unitPrice: 1800,
        },
      ],
      taxRate: 0.08,
      discountRate: 0.05,
      notes: "Includes one revision round on creative.",
      paymentTerms: "Net 15 · Wire or ACH",
      recurring: "none",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "inv_demo_2",
      number: `INV-${new Date().getFullYear()}-002`,
      status: "draft",
      templateId: "modern",
      currency: "USD",
      issueDate: issue,
      dueDate: addDaysISO(30, issue),
      clientId: north.id,
      clientSnapshot: {
        name: north.name,
        email: north.email,
        company: north.company,
        address: north.address,
      },
      lineItems: [
        {
          id: uid("li"),
          description: "Monthly retainer — creative ops",
          quantity: 1,
          unitPrice: 3500,
        },
        {
          id: uid("li"),
          description: "Rush turnaround (48h)",
          quantity: 2,
          unitPrice: 250,
        },
      ],
      taxRate: 0.13,
      discountRate: 0,
      notes: "",
      paymentTerms: "Net 30",
      recurring: "monthly",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function seedState(): AppState {
  const clients = sampleClients();
  return {
    company: DEFAULT_COMPANY,
    clients,
    invoices: sampleInvoices(clients),
  };
}
