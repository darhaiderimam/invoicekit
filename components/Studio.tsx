"use client";

import { useEffect, useMemo, useState } from "react";
import { InvoiceTemplateView } from "@/components/templates";
import { formatMoney, invoiceTotals } from "@/lib/calc";
import { uid } from "@/lib/ids";
import {
  createBlankInvoice,
  duplicateInvoice,
  snapshotClient,
} from "@/lib/invoiceFactory";
import {
  deleteInvoice,
  loadState,
  resetDemoData,
  saveCompany,
  upsertClient,
  upsertInvoice,
} from "@/lib/storage";
import {
  CURRENCIES,
  TEMPLATE_META,
  type AppState,
  type Client,
  type Invoice,
  type InvoiceStatus,
  type TemplateId,
} from "@/lib/types";

type Tab = "invoices" | "editor" | "clients" | "company";

export function Studio() {
  const [state, setState] = useState<AppState | null>(null);
  const [tab, setTab] = useState<Tab>("invoices");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | InvoiceStatus>("all");

  useEffect(() => {
    const loaded = loadState();
    setState(loaded);
    setActiveId(loaded.invoices[0]?.id ?? null);
  }, []);

  const active = useMemo(
    () => state?.invoices.find((i) => i.id === activeId) ?? null,
    [state, activeId],
  );

  if (!state) {
    return <p className="loading">Loading studio…</p>;
  }

  const data = state;

  const filtered = data.invoices.filter(
    (inv) => filter === "all" || inv.status === filter,
  );

  function patchInvoice(next: Invoice) {
    const updated = { ...next, updatedAt: new Date().toISOString() };
    setState((prev) => (prev ? upsertInvoice(prev, updated) : prev));
  }

  function openNew() {
    const client = data.clients[0];
    if (!client) return;
    const inv = createBlankInvoice(
      data.invoices.map((i) => i.number),
      client,
    );
    setState((prev) => (prev ? upsertInvoice(prev, inv) : prev));
    setActiveId(inv.id);
    setTab("editor");
  }

  function openEdit(id: string) {
    setActiveId(id);
    setTab("editor");
  }

  function handleDuplicate(id: string) {
    const source = data.invoices.find((i) => i.id === id);
    if (!source) return;
    const copy = duplicateInvoice(
      source,
      data.invoices.map((i) => i.number),
    );
    setState((prev) => (prev ? upsertInvoice(prev, copy) : prev));
    setActiveId(copy.id);
    setTab("editor");
  }

  function handleDelete(id: string) {
    if (!window.confirm("Delete this invoice?")) return;
    setState((prev) => {
      if (!prev) return prev;
      const next = deleteInvoice(prev, id);
      if (activeId === id) setActiveId(next.invoices[0]?.id ?? null);
      return next;
    });
  }

  function handlePrint() {
    window.print();
  }

  function handleExportJson() {
    if (!active) return;
    const blob = new Blob([JSON.stringify(active, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${active.number}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleReset() {
    if (!window.confirm("Reset to demo data? This replaces local invoices.")) return;
    const seeded = resetDemoData();
    setState(seeded);
    setActiveId(seeded.invoices[0]?.id ?? null);
    setTab("invoices");
  }

  return (
    <div className="studio">
      <nav className="studio-nav no-print">
        {(
          [
            ["invoices", "Invoices"],
            ["editor", "Editor"],
            ["clients", "Clients"],
            ["company", "Company"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
            disabled={id === "editor" && !active}
          >
            {label}
          </button>
        ))}
        <div className="studio-nav__actions">
          <button type="button" className="btn btn-primary" onClick={openNew}>
            New invoice
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleReset}>
            Reset demo
          </button>
        </div>
      </nav>

      {tab === "invoices" ? (
        <section className="panel no-print">
          <div className="panel-head">
            <h2>Invoices</h2>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
            >
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
              <option value="void">Void</option>
            </select>
          </div>
          <div className="invoice-table">
            <div className="invoice-table__head">
              <span>Number</span>
              <span>Client</span>
              <span>Status</span>
              <span>Template</span>
              <span>Total</span>
              <span>Actions</span>
            </div>
            {filtered.length === 0 ? (
              <p className="empty">No invoices in this filter.</p>
            ) : (
              filtered.map((inv) => {
                const totals = invoiceTotals(inv);
                return (
                  <div key={inv.id} className="invoice-table__row">
                    <span>{inv.number}</span>
                    <span>{inv.clientSnapshot.company || inv.clientSnapshot.name}</span>
                    <span className={`pill pill-${inv.status}`}>{inv.status}</span>
                    <span>{TEMPLATE_META[inv.templateId].label}</span>
                    <span>{formatMoney(totals.total, inv.currency)}</span>
                    <span className="row-actions">
                      <button type="button" onClick={() => openEdit(inv.id)}>
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDuplicate(inv.id)}>
                        Duplicate
                      </button>
                      <button type="button" onClick={() => handleDelete(inv.id)}>
                        Delete
                      </button>
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      ) : null}

      {tab === "editor" && active ? (
        <Editor
          state={state}
          invoice={active}
          onChange={patchInvoice}
          onPrint={handlePrint}
          onExport={handleExportJson}
        />
      ) : null}

      {tab === "clients" ? (
        <ClientsPanel
          state={state}
          onChange={(next) => setState(next)}
        />
      ) : null}

      {tab === "company" ? (
        <CompanyPanel
          state={state}
          onChange={(company) => setState((prev) => (prev ? saveCompany(prev, company) : prev))}
        />
      ) : null}

      {active ? (
        <div className="preview-shell" id="invoice-print-root">
          <div className="preview-toolbar no-print">
            <h2>Live preview · {TEMPLATE_META[active.templateId].label}</h2>
            <div className="template-switch">
              {(Object.keys(TEMPLATE_META) as TemplateId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={active.templateId === id ? "active" : ""}
                  onClick={() => patchInvoice({ ...active, templateId: id })}
                >
                  {TEMPLATE_META[id].label}
                </button>
              ))}
            </div>
          </div>
          <div className="preview-frame">
            <InvoiceTemplateView invoice={active} company={state.company} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Editor({
  state,
  invoice,
  onChange,
  onPrint,
  onExport,
}: {
  state: AppState;
  invoice: Invoice;
  onChange: (invoice: Invoice) => void;
  onPrint: () => void;
  onExport: () => void;
}) {
  function setField<K extends keyof Invoice>(key: K, value: Invoice[K]) {
    onChange({ ...invoice, [key]: value });
  }

  function applyClient(clientId: string) {
    const client = state.clients.find((c) => c.id === clientId);
    if (!client) return;
    onChange({
      ...invoice,
      clientId,
      clientSnapshot: snapshotClient(client),
    });
  }

  function updateLine(
    id: string,
    patch: Partial<Invoice["lineItems"][number]>,
  ) {
    setField(
      "lineItems",
      invoice.lineItems.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    );
  }

  function addLine() {
    setField("lineItems", [
      ...invoice.lineItems,
      { id: uid("li"), description: "", quantity: 1, unitPrice: 0 },
    ]);
  }

  function removeLine(id: string) {
    if (invoice.lineItems.length <= 1) return;
    setField(
      "lineItems",
      invoice.lineItems.filter((item) => item.id !== id),
    );
  }

  const totals = invoiceTotals(invoice);

  return (
    <section className="panel editor no-print">
      <div className="panel-head">
        <h2>Editor · {invoice.number}</h2>
        <div className="row-actions">
          <button type="button" className="btn btn-primary" onClick={onPrint}>
            Print / PDF
          </button>
          <button type="button" className="btn btn-ghost" onClick={onExport}>
            Export JSON
          </button>
        </div>
      </div>

      <div className="editor-grid">
        <label>
          Number
          <input
            value={invoice.number}
            onChange={(e) => setField("number", e.target.value)}
          />
        </label>
        <label>
          Status
          <select
            value={invoice.status}
            onChange={(e) => setField("status", e.target.value as InvoiceStatus)}
          >
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
            <option value="void">Void</option>
          </select>
        </label>
        <label>
          Currency
          <select
            value={invoice.currency}
            onChange={(e) => setField("currency", e.target.value)}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Template
          <select
            value={invoice.templateId}
            onChange={(e) => setField("templateId", e.target.value as TemplateId)}
          >
            {(Object.keys(TEMPLATE_META) as TemplateId[]).map((id) => (
              <option key={id} value={id}>
                {TEMPLATE_META[id].label} — {TEMPLATE_META[id].blurb}
              </option>
            ))}
          </select>
        </label>
        <label>
          Issue date
          <input
            type="date"
            value={invoice.issueDate}
            onChange={(e) => setField("issueDate", e.target.value)}
          />
        </label>
        <label>
          Due date
          <input
            type="date"
            value={invoice.dueDate}
            onChange={(e) => setField("dueDate", e.target.value)}
          />
        </label>
        <label>
          Client
          <select
            value={invoice.clientId}
            onChange={(e) => applyClient(e.target.value)}
          >
            {state.clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company || c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tax rate %
          <input
            type="number"
            min={0}
            max={100}
            step={0.1}
            value={Number((invoice.taxRate * 100).toFixed(2))}
            onChange={(e) =>
              setField("taxRate", Math.max(0, Number(e.target.value) || 0) / 100)
            }
          />
        </label>
        <label>
          Discount %
          <input
            type="number"
            min={0}
            max={100}
            step={0.1}
            value={Number((invoice.discountRate * 100).toFixed(2))}
            onChange={(e) =>
              setField(
                "discountRate",
                Math.max(0, Number(e.target.value) || 0) / 100,
              )
            }
          />
        </label>
      </div>

      <h3>Bill-to snapshot</h3>
      <div className="editor-grid">
        <label>
          Company
          <input
            value={invoice.clientSnapshot.company}
            onChange={(e) =>
              setField("clientSnapshot", {
                ...invoice.clientSnapshot,
                company: e.target.value,
              })
            }
          />
        </label>
        <label>
          Contact
          <input
            value={invoice.clientSnapshot.name}
            onChange={(e) =>
              setField("clientSnapshot", {
                ...invoice.clientSnapshot,
                name: e.target.value,
              })
            }
          />
        </label>
        <label>
          Email
          <input
            value={invoice.clientSnapshot.email}
            onChange={(e) =>
              setField("clientSnapshot", {
                ...invoice.clientSnapshot,
                email: e.target.value,
              })
            }
          />
        </label>
        <label className="span-2">
          Address
          <textarea
            value={invoice.clientSnapshot.address}
            onChange={(e) =>
              setField("clientSnapshot", {
                ...invoice.clientSnapshot,
                address: e.target.value,
              })
            }
          />
        </label>
      </div>

      <h3>Line items</h3>
      <div className="lines">
        {invoice.lineItems.map((item) => (
          <div key={item.id} className="line-row">
            <input
              placeholder="Description"
              value={item.description}
              onChange={(e) => updateLine(item.id, { description: e.target.value })}
            />
            <input
              type="number"
              min={0}
              step={1}
              value={item.quantity}
              onChange={(e) =>
                updateLine(item.id, { quantity: Number(e.target.value) || 0 })
              }
            />
            <input
              type="number"
              min={0}
              step={0.01}
              value={item.unitPrice}
              onChange={(e) =>
                updateLine(item.id, { unitPrice: Number(e.target.value) || 0 })
              }
            />
            <span>{formatMoney(item.quantity * item.unitPrice, invoice.currency)}</span>
            <button type="button" onClick={() => removeLine(item.id)}>
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost" onClick={addLine}>
          Add line
        </button>
      </div>

      <div className="editor-grid">
        <label className="span-2">
          Payment terms
          <input
            value={invoice.paymentTerms}
            onChange={(e) => setField("paymentTerms", e.target.value)}
          />
        </label>
        <label className="span-2">
          Notes
          <textarea
            value={invoice.notes}
            onChange={(e) => setField("notes", e.target.value)}
          />
        </label>
      </div>

      <div className="editor-totals">
        <span>Subtotal {formatMoney(totals.subtotal, invoice.currency)}</span>
        <span>Discount {formatMoney(totals.discount, invoice.currency)}</span>
        <span>Tax {formatMoney(totals.tax, invoice.currency)}</span>
        <strong>Total {formatMoney(totals.total, invoice.currency)}</strong>
      </div>

      <p className="hint">
        Tip: save a new client under Clients, then pick them here. Preview updates
        live below — use Print / PDF for a deploy-friendly export.
      </p>
    </section>
  );
}

function ClientsPanel({
  state,
  onChange,
}: {
  state: AppState;
  onChange: (state: AppState) => void;
}) {
  const [draft, setDraft] = useState<Client>({
    id: "",
    name: "",
    email: "",
    company: "",
    address: "",
    notes: "",
  });

  function edit(client: Client) {
    setDraft(client);
  }

  function save() {
    const client: Client = {
      ...draft,
      id: draft.id || uid("cli"),
    };
    onChange(upsertClient(state, client));
    setDraft({
      id: "",
      name: "",
      email: "",
      company: "",
      address: "",
      notes: "",
    });
  }

  return (
    <section className="panel no-print">
      <div className="panel-head">
        <h2>Clients</h2>
      </div>
      <div className="client-list">
        {state.clients.map((c) => (
          <button key={c.id} type="button" className="client-card" onClick={() => edit(c)}>
            <strong>{c.company || c.name}</strong>
            <span>{c.email}</span>
          </button>
        ))}
      </div>
      <h3>{draft.id ? "Edit client" : "New client"}</h3>
      <div className="editor-grid">
        <label>
          Company
          <input
            value={draft.company}
            onChange={(e) => setDraft({ ...draft, company: e.target.value })}
          />
        </label>
        <label>
          Contact name
          <input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          Email
          <input
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
          />
        </label>
        <label className="span-2">
          Address
          <textarea
            value={draft.address}
            onChange={(e) => setDraft({ ...draft, address: e.target.value })}
          />
        </label>
        <label className="span-2">
          Notes
          <input
            value={draft.notes}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
          />
        </label>
      </div>
      <button type="button" className="btn btn-primary" onClick={save}>
        Save client
      </button>
    </section>
  );
}

function CompanyPanel({
  state,
  onChange,
}: {
  state: AppState;
  onChange: (company: AppState["company"]) => void;
}) {
  const c = state.company;
  return (
    <section className="panel no-print">
      <div className="panel-head">
        <h2>Company profile</h2>
      </div>
      <div className="editor-grid">
        <label>
          Legal / studio name
          <input
            value={c.name}
            onChange={(e) => onChange({ ...c, name: e.target.value })}
          />
        </label>
        <label>
          Logo text
          <input
            value={c.logoText}
            onChange={(e) => onChange({ ...c, logoText: e.target.value })}
          />
        </label>
        <label>
          Email
          <input
            value={c.email}
            onChange={(e) => onChange({ ...c, email: e.target.value })}
          />
        </label>
        <label>
          Phone
          <input
            value={c.phone}
            onChange={(e) => onChange({ ...c, phone: e.target.value })}
          />
        </label>
        <label>
          Website
          <input
            value={c.website}
            onChange={(e) => onChange({ ...c, website: e.target.value })}
          />
        </label>
        <label>
          Tax ID
          <input
            value={c.taxId}
            onChange={(e) => onChange({ ...c, taxId: e.target.value })}
          />
        </label>
        <label>
          Accent color
          <input
            type="color"
            value={c.accentColor}
            onChange={(e) => onChange({ ...c, accentColor: e.target.value })}
          />
        </label>
        <label className="span-2">
          Address
          <textarea
            value={c.address}
            onChange={(e) => onChange({ ...c, address: e.target.value })}
          />
        </label>
      </div>
    </section>
  );
}
