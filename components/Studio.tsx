"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { InvoiceTemplateView } from "@/components/templates";
import { formatMoney, invoiceTotals } from "@/lib/calc";
import { parseLineItemsCsv } from "@/lib/csv";
import { uid } from "@/lib/ids";
import {
  createBlankInvoice,
  duplicateInvoice,
  snapshotClient,
} from "@/lib/invoiceFactory";
import { generateNextPeriod } from "@/lib/recurring";
import { buildShareUrl } from "@/lib/share";
import {
  clearAllData,
  deleteInvoice,
  loadDemoData,
  loadState,
  saveCompany,
  upsertClient,
  upsertInvoice,
} from "@/lib/storage";
import {
  CURRENCIES,
  RECURRING_META,
  TEMPLATE_META,
  type AppState,
  type Client,
  type CompanyProfile,
  type Invoice,
  type InvoiceStatus,
  type RecurringInterval,
  type TemplateId,
} from "@/lib/types";

type Tab = "invoices" | "editor" | "clients" | "company";

type ShareResult = "shared" | "aborted" | "unavailable";

async function tryNativeShare(data: {
  title: string;
  text: string;
  url: string;
}): Promise<ShareResult> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return "unavailable";
  }

  const attempts: ShareData[] = [];

  // Windows prefers a file payload for the system Share sheet.
  try {
    const file = new File(
      [`${data.title}\n\n${data.text}\n\n${data.url}\n`],
      "invoice-share.txt",
      { type: "text/plain" },
    );
    const withFile: ShareData = {
      title: data.title,
      text: data.text,
      files: [file],
    };
    if (!navigator.canShare || navigator.canShare(withFile)) {
      attempts.push(withFile);
    }
  } catch {
    // File constructor / canShare may fail in older browsers.
  }

  const withUrl: ShareData = {
    title: data.title,
    text: data.text,
    url: data.url,
  };
  if (!navigator.canShare || navigator.canShare(withUrl)) {
    attempts.push(withUrl);
  }

  // Long encoded URLs often fail `url` — put link in text instead.
  attempts.push({
    title: data.title,
    text: `${data.text}\n${data.url}`,
  });

  for (const attempt of attempts) {
    try {
      await navigator.share(attempt);
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "aborted";
      }
    }
  }
  return "unavailable";
}

function ShareIcon() {
  return (
    <svg
      className="btn-share__icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="6" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="18" cy="19" r="2.5" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M8.5 10.8 15.5 6.7M8.5 13.2l7 4.1"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Studio() {
  const [state, setState] = useState<AppState | null>(null);
  const [tab, setTab] = useState<Tab>("invoices");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | InvoiceStatus>("all");
  const [shareSheet, setShareSheet] = useState<{
    url: string;
    title: string;
    text: string;
  } | null>(null);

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
    let client = data.clients[0];
    let nextState = data;
    if (!client) {
      client = {
        id: uid("cli"),
        name: "New client",
        email: "",
        company: "New client",
        address: "",
        notes: "",
      };
      nextState = upsertClient(data, client);
      setState(nextState);
    }
    const inv = createBlankInvoice(
      nextState.invoices.map((i) => i.number),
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

  function handleClear() {
    if (!window.confirm("Clear all invoices and clients from this browser?")) return;
    const empty = clearAllData();
    setState(empty);
    setActiveId(null);
    setTab("invoices");
  }

  function handleLoadDemo() {
    if (
      data.invoices.length > 0 &&
      !window.confirm("Replace current data with the demo invoices?")
    ) {
      return;
    }
    const seeded = loadDemoData();
    setState(seeded);
    setActiveId(seeded.invoices[0]?.id ?? null);
    setTab("invoices");
  }

  function handleNextPeriod(source: Invoice) {
    const next = generateNextPeriod(
      source,
      data.invoices.map((i) => i.number),
    );
    setState((prev) => (prev ? upsertInvoice(prev, next) : prev));
    setActiveId(next.id);
    setTab("editor");
  }

  async function handleShare(invoice: Invoice) {
    const url = buildShareUrl(invoice, data.company);
    const title = `Invoice ${invoice.number} · ${data.company.name}`;
    const text = `${invoice.clientSnapshot.company || invoice.clientSnapshot.name} — ${invoice.number}`;
    const payload = { url, title, text };

    const opened = await tryNativeShare(payload);
    if (opened === "shared" || opened === "aborted") return;
    // Native sheet unavailable / rejected long URL — open in-app share window.
    setShareSheet(payload);
  }

  function handleMailtoSent(invoice: Invoice) {
    const email = invoice.clientSnapshot.email.trim();
    if (!email) {
      window.alert("Add a client email on the bill-to snapshot first.");
      return;
    }
    const totals = invoiceTotals(invoice);
    // Keep mailto short — embedding the share token blows past browser URL limits.
    const subject = `Invoice ${invoice.number} from ${data.company.name}`;
    const body = [
      `Hi ${invoice.clientSnapshot.name || "there"},`,
      "",
      `Please find invoice ${invoice.number} for ${formatMoney(totals.total, invoice.currency)}.`,
      `Due: ${invoice.dueDate}`,
      `Payment terms: ${invoice.paymentTerms || "—"}`,
      "",
      "I've also copied a shareable invoice link to the clipboard — paste it below if helpful.",
      "",
      "Thanks,",
      data.company.name,
      data.company.email,
    ].join("\n");

    const href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const shareUrl = buildShareUrl(invoice, data.company);
    void navigator.clipboard.writeText(shareUrl).catch(() => undefined);

    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    patchInvoice({ ...invoice, status: "sent" });
  }

  return (
    <div className="studio">
      {shareSheet ? (
        <ShareSheet
          {...shareSheet}
          onClose={() => setShareSheet(null)}
        />
      ) : null}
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
          <button type="button" className="btn btn-ghost" onClick={handleLoadDemo}>
            Load demo
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleClear}>
            Clear all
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
          onShare={() => handleShare(active)}
          onMailtoSent={() => handleMailtoSent(active)}
          onNextPeriod={() => handleNextPeriod(active)}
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
  onShare,
  onMailtoSent,
  onNextPeriod,
}: {
  state: AppState;
  invoice: Invoice;
  onChange: (invoice: Invoice) => void;
  onPrint: () => void;
  onExport: () => void;
  onShare: () => void;
  onMailtoSent: () => void;
  onNextPeriod: () => void;
}) {
  const csvRef = useRef<HTMLInputElement>(null);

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

  function importCsv(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const items = parseLineItemsCsv(text);
      if (!items.length) {
        window.alert("No line items found in that CSV.");
        return;
      }
      const replace = window.confirm(
        `Import ${items.length} line(s)? OK replaces current lines; Cancel appends.`,
      );
      setField(
        "lineItems",
        replace ? items : [...invoice.lineItems, ...items],
      );
    };
    reader.readAsText(file);
  }

  const totals = invoiceTotals(invoice);

  return (
    <section className="panel editor no-print">
      <div className="panel-head">
        <h2>Editor · {invoice.number}</h2>
        <div className="row-actions">
          <button type="button" className="btn btn-primary" onClick={onPrint}>
            Print / Save PDF
          </button>
          <button type="button" className="btn btn-share" onClick={onShare}>
            <ShareIcon />
            Share
          </button>
          <button type="button" className="btn btn-ghost" onClick={onMailtoSent}>
            Email &amp; mark sent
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
          Recurring
          <select
            value={invoice.recurring}
            onChange={(e) =>
              setField("recurring", e.target.value as RecurringInterval)
            }
          >
            {(Object.keys(RECURRING_META) as RecurringInterval[]).map((id) => (
              <option key={id} value={id}>
                {RECURRING_META[id]}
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

      {invoice.recurring !== "none" ? (
        <p className="hint">
          Retainer set to {RECURRING_META[invoice.recurring]}.{" "}
          <button type="button" className="btn btn-ghost" onClick={onNextPeriod}>
            Generate next period
          </button>
        </p>
      ) : null}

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

      <div className="panel-head" style={{ marginTop: "0.5rem" }}>
        <h3>Line items</h3>
        <div className="row-actions">
          <input
            ref={csvRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importCsv(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => csvRef.current?.click()}
          >
            Import CSV
          </button>
          <button type="button" className="btn btn-ghost" onClick={addLine}>
            Add line
          </button>
        </div>
      </div>
      <p className="hint">
        CSV columns: description, quantity, unitPrice (header optional).
      </p>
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
        Tip: copy a share link (encoded in the URL, no database), email &amp; mark
        sent, or print/PDF. Retainer invoices can spawn the next period.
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
  onChange: (company: CompanyProfile) => void;
}) {
  const c = state.company;
  const logoRef = useRef<HTMLInputElement>(null);

  function onLogoFile(file: File) {
    if (!file.type.startsWith("image/")) {
      window.alert("Please choose an image file.");
      return;
    }
    if (file.size > 400_000) {
      window.alert("Keep logos under ~400KB for localStorage.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onChange({ ...c, logoDataUrl: String(reader.result ?? "") });
    };
    reader.readAsDataURL(file);
  }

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
        <label className="span-2">
          Logo image
          <div className="logo-upload">
            {c.logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="brand-logo" src={c.logoDataUrl} alt="Logo preview" />
            ) : (
              <span className="hint">No image — logo text is used on templates.</span>
            )}
            <input
              ref={logoRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onLogoFile(file);
                e.target.value = "";
              }}
            />
            <div className="row-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => logoRef.current?.click()}
              >
                Upload logo
              </button>
              {c.logoDataUrl ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onChange({ ...c, logoDataUrl: "" })}
                >
                  Remove
                </button>
              ) : null}
            </div>
          </div>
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

function ShareSheet({
  url,
  title,
  text,
  onClose,
}: {
  url: string;
  title: string;
  text: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt("Copy this share link:", url);
    }
  }

  async function retryNative() {
    const result = await tryNativeShare({ title, text, url });
    if (result === "shared" || result === "aborted") onClose();
  }

  const apps = [
    {
      label: "Email",
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
    },
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
  ];

  return (
    <div className="share-sheet-backdrop no-print" role="presentation" onClick={onClose}>
      <div
        className="share-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Share link"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="share-sheet__head">
          <div className="share-sheet__title">
            <ShareIcon />
            <strong>Share link</strong>
          </div>
          <button type="button" className="share-sheet__close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>

        <div className="share-sheet__card">
          <div className="share-sheet__card-body">
            <strong>{title}</strong>
            <span title={url}>{url}</span>
          </div>
          <button type="button" className="btn btn-ghost" onClick={copyLink}>
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>

        <p className="share-sheet__label">Share using</p>
        <div className="share-sheet__apps">
          <button type="button" className="share-sheet__app" onClick={() => void retryNative()}>
            <span className="share-sheet__app-icon" aria-hidden>
              ⎋
            </span>
            System share
          </button>
          {apps.map((app) => (
            <a
              key={app.label}
              className="share-sheet__app"
              href={app.href}
              target="_blank"
              rel="noreferrer"
            >
              <span className="share-sheet__app-icon" aria-hidden>
                {app.label[0]}
              </span>
              {app.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
