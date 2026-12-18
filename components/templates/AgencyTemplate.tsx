import { BrandMark } from "@/components/BrandMark";
import { formatMoney, lineAmount } from "@/lib/calc";
import type { TemplateProps } from "@/components/templates/shared";
import { useTemplateModel } from "@/components/templates/shared";

export function AgencyTemplate(props: TemplateProps) {
  const { invoice, company, totals } = useTemplateModel(props);
  const money = (n: number) => formatMoney(n, invoice.currency);
  const accent = company.accentColor || "#0f766e";

  return (
    <article className="tpl tpl-agency" style={{ ["--tpl-accent" as string]: accent }}>
      <div className="tpl-agency__banner">
        <div>
          <p className="tpl-agency__mark">
            <BrandMark company={company} />
          </p>
          <h1>Statement of fees</h1>
          <p className="tpl-muted">{company.name} · Creative & marketing operations</p>
          {invoice.recurring && invoice.recurring !== "none" ? (
            <p className="tpl-muted">Retainer · {invoice.recurring}</p>
          ) : null}
        </div>
        <div className="tpl-agency__chip">
          <span className={`status status-${invoice.status}`}>{invoice.status}</span>
          <strong>{invoice.number}</strong>
          <span>
            {invoice.issueDate} / due {invoice.dueDate}
          </span>
        </div>
      </div>

      <div className="tpl-grid-2">
        <section>
          <h2>Studio</h2>
          <pre className="tpl-addr">{company.address}</pre>
          <p>{company.email}</p>
          <p>{company.phone}</p>
          {company.taxId ? <p>{company.taxId}</p> : null}
        </section>
        <section>
          <h2>Client</h2>
          <p className="tpl-agency__client">
            {invoice.clientSnapshot.company || invoice.clientSnapshot.name}
          </p>
          <p>{invoice.clientSnapshot.name}</p>
          <pre className="tpl-addr">{invoice.clientSnapshot.address}</pre>
          <p>{invoice.clientSnapshot.email}</p>
        </section>
      </div>

      <table className="tpl-table tpl-table--agency">
        <thead>
          <tr>
            <th>Deliverable</th>
            <th>Qty</th>
            <th>Fee</th>
            <th>Line</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lineItems.map((item) => (
            <tr key={item.id}>
              <td>{item.description}</td>
              <td>{item.quantity}</td>
              <td>{money(item.unitPrice)}</td>
              <td>{money(lineAmount(item))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="tpl-agency__summary">
        <div>
          <h2>Notes</h2>
          <p>{invoice.notes || "—"}</p>
          <p className="tpl-muted">{invoice.paymentTerms}</p>
        </div>
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{money(totals.subtotal)}</dd>
          </div>
          {totals.discount > 0 ? (
            <div>
              <dt>Discount</dt>
              <dd>-{money(totals.discount)}</dd>
            </div>
          ) : null}
          <div>
            <dt>Tax</dt>
            <dd>{money(totals.tax)}</dd>
          </div>
          <div className="tpl-grand">
            <dt>Amount due</dt>
            <dd>{money(totals.total)}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}
