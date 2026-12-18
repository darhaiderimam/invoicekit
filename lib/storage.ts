import { DEFAULT_COMPANY, seedState } from "@/lib/sample";
import type { AppState, CompanyProfile, Client, Invoice } from "@/lib/types";

const KEY = "invoicekit.v1";

export function loadState(): AppState {
  if (typeof window === "undefined") return seedState();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      const seeded = seedState();
      window.localStorage.setItem(KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed?.company || !Array.isArray(parsed.clients) || !Array.isArray(parsed.invoices)) {
      const seeded = seedState();
      window.localStorage.setItem(KEY, JSON.stringify(seeded));
      return seeded;
    }
    return migrateState(parsed);
  } catch {
    return seedState();
  }
}

export function saveState(state: AppState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

export function upsertInvoice(state: AppState, invoice: Invoice): AppState {
  const idx = state.invoices.findIndex((i) => i.id === invoice.id);
  const invoices = [...state.invoices];
  if (idx >= 0) invoices[idx] = invoice;
  else invoices.unshift(invoice);
  const next = { ...state, invoices };
  saveState(next);
  return next;
}

export function deleteInvoice(state: AppState, id: string): AppState {
  const next = {
    ...state,
    invoices: state.invoices.filter((i) => i.id !== id),
  };
  saveState(next);
  return next;
}

export function upsertClient(state: AppState, client: Client): AppState {
  const idx = state.clients.findIndex((c) => c.id === client.id);
  const clients = [...state.clients];
  if (idx >= 0) clients[idx] = client;
  else clients.push(client);
  const next = { ...state, clients };
  saveState(next);
  return next;
}

export function saveCompany(state: AppState, company: CompanyProfile): AppState {
  const next = { ...state, company };
  saveState(next);
  return next;
}

function migrateState(state: AppState): AppState {
  const company = {
    ...DEFAULT_COMPANY,
    ...state.company,
    logoDataUrl: state.company.logoDataUrl ?? "",
  };
  const invoices = state.invoices.map((inv) => ({
    ...inv,
    recurring: inv.recurring ?? "none",
  }));
  return { ...state, company, invoices };
}

/** Wipe invoices/clients; keep a blank company profile shell. */
export function clearAllData(): AppState {
  const empty: AppState = {
    company: { ...DEFAULT_COMPANY },
    clients: [],
    invoices: [],
  };
  saveState(empty);
  return empty;
}

/** Restore the sample invoices + clients. */
export function loadDemoData(): AppState {
  const seeded = seedState();
  saveState(seeded);
  return seeded;
}
