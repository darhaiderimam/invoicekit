import { BrandMark } from "@/components/BrandMark";
import { formatMoney, lineAmount } from "@/lib/calc";
import type { TemplateProps } from "@/components/templates/shared";
import { useTemplateModel } from "@/components/templates/shared";

export function MinimalTemplate(props: TemplateProps) {
  const { invoice, company, totals } = useTemplateModel(props);
  const money = (n: number) => formatMoney(n, invoice.currency);

  return (
    <article className="tpl tpl-minimal">
      <header className="tpl-minimal__head">
        <div>
          <p className="tpl-minimal__brand">
            <BrandMark company={company} />
          </p>
          <p className="tpl-muted">{company.name}</p>
          <p className="tpl-muted">{company.website}</p>
        </div>
        <div className="tpl-right">
          <p className="tpl-minimal__num">{invoice.number}</p>
          <p className="tpl-muted">
            {invoice.issueDate} → {invoice.dueDate}
          </p>
        </div>
      </header>

      <section className="tpl-minimal__parties">
        <div>
          <p className="tpl-eyebrow">From</p>
          <pre className="tpl-addr">{company.address}</pre>
          <p>{company.email}</p>
        </div>
        <div>
          <p className="tpl-eyebrow">To</p>
          <p>{invoice.clientSnapshot.company}</p>
          <p>{invoice.clientSnapshot.name}</p>
          <pre className="tpl-addr">{invoice.clientSnapshot.address}</pre>
        </div>
      </section>

      <table className="tpl-table tpl-table--minimal">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lineItems.map((item) => (
            <tr key={item.id}>
              <td>
                <div>{item.description}</div>
                <span className="tpl-muted">{money(item.unitPrice)} each</span>
              </td>
              <td>{item.quantity}</td>
              <td>{money(lineAmount(item))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="tpl-minimal__foot">
        <p className={`status status-${invoice.status}`}>{invoice.status}</p>
        <div>
          <p>Subtotal {money(totals.subtotal)}</p>
          {totals.discount > 0 ? <p>Discount -{money(totals.discount)}</p> : null}
          <p>Tax {money(totals.tax)}</p>
          <p className="tpl-minimal__total">{money(totals.total)}</p>
        </div>
      </footer>
      {invoice.notes || invoice.paymentTerms ? (
        <p className="tpl-muted tpl-minimal__notes">
          {[invoice.paymentTerms, invoice.notes].filter(Boolean).join(" · ")}
        </p>
      ) : null}
    </article>
  );
}
