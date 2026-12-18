import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono, Source_Sans_3 } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const body = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const display = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "InvoiceKit — multi-template invoice studio",
  description:
    "Agency invoice studio with Classic, Modern, Minimal, and Agency templates. Clients, tax, discounts, statuses, print/PDF — Next.js, Vercel-ready.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} ${mono.variable}`}>
      <body>
        <div className="page-shell">
          <header className="site-header no-print">
            <Link className="brand" href="/">
              InvoiceKit
            </Link>
            <nav className="nav-links">
              <a href="/api/health">Health</a>
              <a href="https://github.com/darhaiderimam/invoicekit">GitHub</a>
            </nav>
          </header>
          <main>{children}</main>
          <footer className="site-footer no-print">
            <p>
              InvoiceKit · multi-template billing for creative ops ·{" "}
              <a href="https://github.com/darhaiderimam">darhaiderimam</a> · MIT
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
