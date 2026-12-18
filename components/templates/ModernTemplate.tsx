import { BrandMark } from "@/components/BrandMark";
import { formatMoney, lineAmount } from "@/lib/calc";
import type { TemplateProps } from "@/components/templates/shared";
import { useTemplateModel } from "@/components/templates/shared";

export function ModernTemplate(props: TemplateProps) {
  const { invoice, company, totals } = useTemplateModel(props);
  const money = (n: number) => formatMoney(n, invoice.currency);
  const accent = company.accentColor || "#0f766e";

  return (
    <article className="tpl tpl-modern" style={{ ["--tpl-accent" as string]: accent }}>
      <aside className="tpl-modern__side">
        <p className="tpl-modern__logo">
          <BrandMark company={company} className="brand-logo--on-dark" />
        </p>
        <p className="tpl-modern__status">{invoice.status}</p>
        <div className="tpl-modern__meta">
          <p>{invoice.number}</p>
          <p>Issue {invoice.issueDate}</p>
          <p>Due {invoice.dueDate}</p>
        </div>
        <div className="tpl-modern__from">
          <p>{company.name}</p>
          <pre className="tpl-addr">{company.address}</pre>
          <p>{company.email}</p>
        </div>
      </aside>
      <div className="tpl-modern__body">
        <header>
          <h1>Invoice</h1>
          <p className="tpl-muted">Prepared for</p>
          <h2>{invoice.clientSnapshot.company || invoice.clientSnapshot.name}</h2>
          <p>{invoice.clientSnapshot.name}</p>
          <pre className="tpl-addr">{invoice.clientSnapshot.address}</pre>
        </header>

        <ul className="tpl-modern__lines">
          {invoice.lineItems.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.description}</strong>
                <span>
                  {item.quantity} × {money(item.unitPrice)}
                </span>
              </div>
              <strong>{money(lineAmount(item))}</strong>
            </li>
          ))}
        </ul>

        <div className="tpl-modern__foot">
          <div>
            {invoice.paymentTerms ? <p>{invoice.paymentTerms}</p> : null}
            {invoice.notes ? <p className="tpl-muted">{invoice.notes}</p> : null}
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
              <dt>Total due</dt>
              <dd>{money(totals.total)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </article>
  );
}
