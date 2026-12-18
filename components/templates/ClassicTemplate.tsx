import { BrandMark } from "@/components/BrandMark";
import { formatMoney, lineAmount } from "@/lib/calc";
import type { TemplateProps } from "@/components/templates/shared";
import { useTemplateModel } from "@/components/templates/shared";

export function ClassicTemplate(props: TemplateProps) {
  const { invoice, company, totals } = useTemplateModel(props);
  const money = (n: number) => formatMoney(n, invoice.currency);

  return (
    <article className="tpl tpl-classic">
      <header className="tpl-classic__head">
        <div>
          <p className="tpl-eyebrow">
            <BrandMark company={company} />
          </p>
          <h1>Invoice</h1>
          <p className="tpl-muted">{company.name}</p>
          {invoice.recurring && invoice.recurring !== "none" ? (
            <p className="tpl-muted">Recurring · {invoice.recurring}</p>
          ) : null}
        </div>
        <div className="tpl-right">
          <p>
            <strong>{invoice.number}</strong>
          </p>
          <p>Issued {invoice.issueDate}</p>
          <p>Due {invoice.dueDate}</p>
          <p className={`status status-${invoice.status}`}>{invoice.status}</p>
        </div>
      </header>

      <div className="tpl-grid-2">
        <section>
          <h2>From</h2>
          <p>{company.name}</p>
          <pre className="tpl-addr">{company.address}</pre>
          <p>{company.email}</p>
          <p>{company.phone}</p>
          {company.taxId ? <p>Tax ID: {company.taxId}</p> : null}
        </section>
        <section>
          <h2>Bill to</h2>
          <p>{invoice.clientSnapshot.company || invoice.clientSnapshot.name}</p>
          <p>{invoice.clientSnapshot.name}</p>
          <pre className="tpl-addr">{invoice.clientSnapshot.address}</pre>
          <p>{invoice.clientSnapshot.email}</p>
        </section>
      </div>

      <table className="tpl-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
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

      <div className="tpl-totals">
        <div className="tpl-notes">
          {invoice.paymentTerms ? <p>Terms: {invoice.paymentTerms}</p> : null}
          {invoice.notes ? <p>{invoice.notes}</p> : null}
        </div>
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{money(totals.subtotal)}</dd>
          </div>
          {totals.discount > 0 ? (
            <div>
              <dt>Discount ({Math.round(invoice.discountRate * 100)}%)</dt>
              <dd>-{money(totals.discount)}</dd>
            </div>
          ) : null}
          <div>
            <dt>Tax ({Math.round(invoice.taxRate * 100)}%)</dt>
            <dd>{money(totals.tax)}</dd>
          </div>
          <div className="tpl-grand">
            <dt>Total</dt>
            <dd>{money(totals.total)}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}
