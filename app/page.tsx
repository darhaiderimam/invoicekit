import { Studio } from "@/components/Studio";

export default function HomePage() {
  return (
    <>
      <section className="hero no-print">
        <h1 className="brand-hero">InvoiceKit</h1>
        <p className="lede">
          Multi-template invoice studio for agencies — four layouts, client
          book, tax &amp; discount math, draft/sent/paid workflow, live preview,
          and print/PDF. Runs fully in the browser (localStorage) so it deploys
          cleanly on Vercel.
        </p>
      </section>
      <Studio />
    </>
  );
}
