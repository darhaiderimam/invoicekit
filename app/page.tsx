import { Studio } from "@/components/Studio";

export default function HomePage() {
  return (
    <>
      <section className="hero no-print">
        <h1 className="brand-hero">InvoiceKit</h1>
        <p className="lede">
          Multi-template invoice studio for agencies — four layouts, logo upload,
          retainers, CSV line import, shareable links, mailto mark-sent, and
          print/PDF. Runs fully in the browser (localStorage) so it deploys
          cleanly on Vercel.
        </p>
      </section>
      <Studio />
    </>
  );
}
