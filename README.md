# InvoiceKit

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ed?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-black?logo=vercel&logoColor=white)](https://invoicekit-rho.vercel.app/)

Multi-template **invoice studio** for creative / marketing agencies. Not a one-page form — full draft workflow with clients, company profile, tax & discount math, four visual templates, live preview, JSON export, and browser print/PDF.

Designed for **Vercel** (Next.js, no Python, no required database — `localStorage` persistence).

## Live demo

**https://invoicekit-rho.vercel.app/**

![InvoiceKit screenshot](docs/screenshot.png)

## Features

- **4 templates**: Classic, Modern, Minimal, Agency (switch live)
- Invoice list with status filter (`draft` / `sent` / `paid` / `void`)
- Line items, tax %, discount %, multi-currency
- **Logo upload** (data URL) or logo text fallback on every template
- **Recurring / retainer** intervals + generate next period
- **Shareable** `/i/[id]?p=…` links (payload encoded in the URL, no DB)
- **CSV line-item import** (description, quantity, unitPrice)
- **Email & mark sent** (mailto with totals + share link)
- Client directory + bill-to snapshot on each invoice
- Company profile (brand mark, accent color, tax ID)
- Duplicate invoice, export JSON, Print / PDF
- Demo seed data, **Load demo**, and **Clear all**
- Vitest + GitHub Actions CI

## Quick start

```bash
git clone https://github.com/darhaiderimam/invoicekit.git
cd invoicekit
npm install
npm run dev
```

Open **http://localhost:8098**

```bash
docker compose up --build
```

## Deploy on Vercel

Import the GitHub repo → Framework **Next.js** → Deploy. No env vars required.

Live: **https://invoicekit-rho.vercel.app/**

## License

MIT · [@darhaiderimam](https://github.com/darhaiderimam)
