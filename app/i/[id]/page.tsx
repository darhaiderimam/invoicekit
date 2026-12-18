"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { InvoiceTemplateView } from "@/components/templates";
import { decodeSharePayload } from "@/lib/share";

function ShareView({ id }: { id: string }) {
  const search = useSearchParams();
  const token = search.get("p") ?? "";

  const payload = useMemo(
    () => (token ? decodeSharePayload(token) : null),
    [token],
  );

  if (!token) {
    return (
      <section className="panel share-panel">
        <h1>Missing share payload</h1>
        <p className="lede">
          Open a link that includes the encoded <code>?p=</code> token from
          InvoiceKit (Copy share link). Invoice id in the path is only a label.
        </p>
        <p className="hint">Expected path: /i/{id}?p=…</p>
        <Link className="btn btn-primary" href="/">
          Back to studio
        </Link>
      </section>
    );
  }

  if (!payload) {
    return (
      <section className="panel share-panel">
        <h1>Invalid or corrupted link</h1>
        <p className="lede">
          This share token could not be decoded. Ask the sender to copy the link
          again from InvoiceKit.
        </p>
        <Link className="btn btn-primary" href="/">
          Back to studio
        </Link>
      </section>
    );
  }

  return (
    <div className="share-page">
      <header className="share-bar no-print">
        <div>
          <p className="share-bar__brand">InvoiceKit</p>
          <h1>
            {payload.invoice.number}
            <span className={`pill pill-${payload.invoice.status}`}>
              {payload.invoice.status}
            </span>
          </h1>
          <p className="hint">
            Read-only share · data travels in the URL (no server database).
          </p>
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.print()}
          >
            Print / Save PDF
          </button>
          <Link className="btn btn-ghost" href="/">
            Open studio
          </Link>
        </div>
      </header>
      <div className="preview-frame" id="invoice-print-root">
        <InvoiceTemplateView
          invoice={payload.invoice}
          company={payload.company}
        />
      </div>
    </div>
  );
}

export default function ShareInvoicePage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <Suspense fallback={<p className="loading">Loading invoice…</p>}>
      <ShareView id={params.id} />
    </Suspense>
  );
}
