import { amountInWords } from "./amount-in-words";
import type { Company } from "../data/mock";

type InvoicePrintLine = {
  barcode?: string;
  description?: string;
  itemName?: string;
  name?: string;
  productName?: string;
  quantity?: number | string;
  qty?: number | string;
  uom?: string;
  unitPrice?: number | string;
  rate?: number | string;
  vatRate?: number | string;
  vatPercent?: number | string;
  vatAmt?: number | string;
  vatAmount?: number | string;
};

export type SalesInvoicePrintRecord = {
  id: string;
  companyId?: string;
  customer?: string;
  amount?: number;
  invoiceDate?: string;
  due?: string;
  status?: string;
  salesType?: string;
  salesperson?: string;
  referenceNo?: string;
  shipmentAmount?: number;
  discount?: number;
  vat?: number;
  itemsJson?: string;
  notes?: string;
  termsAndConditions?: string;
};

type InvoicePrintClient = {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  contactPersonName?: string;
  contactPersonNumber?: string;
  vatNumber?: string;
  vatin?: string;
  address?: string;
  paymentTerms?: string;
  contacts?: Array<string | { contactName?: string; email?: string; phone?: string }>;
  locations?: Array<string | { locationName?: string; name?: string }>;
};

const escapeHtml = (value: unknown): string => String(value ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");

const numericValue = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatNumber = (value: number, company: Company): string => new Intl.NumberFormat(undefined, {
  minimumFractionDigits: company.currencyDecimals ?? 3,
  maximumFractionDigits: company.currencyDecimals ?? 3
}).format(value);

const formatDate = (date: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : date || "—";
};

const readInvoiceLines = (itemsJson?: string): { lines: InvoicePrintLine[]; invalid: boolean } => {
  if (!itemsJson) return { lines: [], invalid: false };
  try {
    const parsed: unknown = JSON.parse(itemsJson);
    if (!Array.isArray(parsed)) return { lines: [], invalid: true };
    const lines = parsed.filter((line): line is InvoicePrintLine =>
      typeof line === "object" && line !== null
    );
    return { lines, invalid: lines.length !== parsed.length };
  } catch {
    return { lines: [], invalid: true };
  }
};

export function createSalesInvoicePrintHtml(
  invoice: SalesInvoicePrintRecord,
  company: Company,
  client: InvoicePrintClient | undefined
): string {
  const { lines, invalid } = readInvoiceLines(invoice.itemsJson);
  const currency = company.currencyCode || company.currency;
  const invoiceDate = formatDate(invoice.invoiceDate || invoice.due || "");
  const lineSubtotal = lines.reduce(
    (total, line) => total + numericValue(line.quantity ?? line.qty) * numericValue(line.unitPrice ?? line.rate),
    0
  );
  const fallbackSubtotal = Math.max(numericValue(invoice.amount) - numericValue(invoice.vat) + numericValue(invoice.discount), 0);
  const netTotal = lineSubtotal !== 0 ? lineSubtotal : fallbackSubtotal;
  const discount = Math.min(Math.max(numericValue(invoice.discount), 0), netTotal);
  const afterDiscount = Math.max(netTotal - discount, 0);
  const discountRatio = netTotal > 0 ? afterDiscount / netTotal : 1;
  const discountPercent = netTotal > 0 ? (discount / netTotal) * 100 : 0;
  const shipment = Math.max(numericValue(invoice.shipmentAmount), 0);
  const vatTotal = numericValue(invoice.vat);
  const grandTotal = numericValue(invoice.amount) || afterDiscount + vatTotal;
  const vatRates = Array.from(new Set(lines.map((line) => {
    const rawRate = numericValue(line.vatRate ?? line.vatPercent ?? company.defaultVatRate ?? 0);
    return Number((rawRate > 1 ? rawRate : rawRate * 100).toFixed(2));
  })));
  const vatColumn = vatRates.length === 1
    ? `VAT (${vatRates[0].toFixed(0)}%)`
    : vatRates.length === 0 && company.defaultVatRate
      ? `VAT (${company.defaultVatRate.toFixed(0)}%)`
      : "VAT";

  const lineRows = lines.map((line, index) => {
    const quantity = numericValue(line.quantity ?? line.qty);
    const unitPrice = numericValue(line.unitPrice ?? line.rate);
    const lineAmount = quantity * unitPrice;
    const lineDiscount = lineAmount * (1 - discountRatio);
    const rawRate = numericValue(line.vatRate ?? line.vatPercent ?? company.defaultVatRate ?? 0);
    const vatRate = rawRate > 1 ? rawRate / 100 : rawRate;
    const storedVat = line.vatAmt ?? line.vatAmount;
    const lineVat = storedVat === undefined
      ? lineAmount * vatRate * discountRatio
      : numericValue(storedVat) * discountRatio;
    const lineTotal = lineAmount * discountRatio + lineVat;
    const description = line.description || line.itemName || line.productName || line.name || "—";

    return `<tr>
      <td class="center">${index + 1}</td>
      <td>${escapeHtml(description)}</td>
      <td class="numeric">${formatNumber(unitPrice, company)}</td>
      <td class="center">${quantity}</td>
      <td class="numeric">${formatNumber(lineDiscount, company)}</td>
      <td class="numeric">${formatNumber(lineVat, company)}</td>
      <td class="numeric">${formatNumber(lineTotal, company)}</td>
    </tr>`;
  }).join("");

  const contact = client?.contacts?.find((item) => typeof item !== "string");
  const contactName = client?.contactPersonName || (typeof contact === "object" ? contact?.contactName : "") || "";
  const customerEmail = client?.email || (typeof contact === "object" ? contact?.email : "") || "";
  const customerPhone = client?.contactPersonNumber || client?.phone || (typeof contact === "object" ? contact?.phone : "") || "";
  const customerAddress = client?.address || (client?.locations || [])
    .map((item) => typeof item === "string" ? item : item.locationName || item.name || "")
    .filter(Boolean)
    .join(", ");
  const fallbackLogoUrl = "/ggms-logo.png";
  const logoUrl = company.logoUrl?.trim() || fallbackLogoUrl;
  const logo = `<img class="logo" src="${escapeHtml(logoUrl)}" onerror="this.onerror=null;this.src='${fallbackLogoUrl}'" alt="${escapeHtml(company.name)} logo">`;
  const note = invoice.notes || invoice.termsAndConditions || "";
  const supplierDetails = [
    company.crNumber ? `<div><b>CR No:</b> ${escapeHtml(company.crNumber)}</div>` : "",
    company.taxNumber ? `<div><b>VATIN:</b> ${escapeHtml(company.taxNumber)}</div>` : "",
    company.address ? `<div><b>Address:</b> ${escapeHtml(company.address)}</div>` : "",
    company.email ? `<div><b>Email:</b> ${escapeHtml(company.email)}</div>` : "",
    company.contactNo ? `<div><b>Phone:</b> ${escapeHtml(company.contactNo)}</div>` : ""
  ].join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(invoice.id)} - Sales Tax Invoice</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #e2e8f0; color: #111; font: 10px Arial, sans-serif; }
    .toolbar { position: sticky; top: 0; z-index: 1; display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px; background: #0f172a; }
    .toolbar button { border: 0; border-radius: 6px; padding: 9px 14px; color: white; background: #2563eb; font-weight: 700; cursor: pointer; }
    .toolbar button.close { background: #475569; }
    .page { width: 210mm; height: 297mm; margin: 20px auto; padding: 10mm; overflow: hidden; background: white; box-shadow: 0 2px 12px #0f172a22; }
    .page-content { display: flex; flex-direction: column; width: 100%; min-height: 277mm; transform-origin: top left; }
    .brand-header { display: grid; grid-template-columns: 1fr 2fr 1fr; align-items: center; min-height: 36mm; }
    .logo { display: block; width: 38mm; height: 32mm; object-fit: contain; }
    .invoice-title { text-align: center; font-size: 20px; font-weight: 800; }
    .meta-band { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #222; }
    .meta-title { display: grid; place-items: center; padding: 12px; background: #91c47f; color: white; font-size: 16px; font-weight: 800; text-align: center; }
    .meta-table { width: 100%; border-collapse: collapse; }
    .meta-table td { border: 1px solid #222; padding: 5px 7px; font-weight: 700; }
    .meta-table td:first-child { width: 42%; background: #d7e8d0; }
    .parties { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #222; border-top: 0; }
    .party { min-height: 39mm; padding: 8px; line-height: 1.35; }
    .party + .party { border-left: 1px solid #222; }
    .party-title { margin-bottom: 3px; font-weight: 800; text-transform: uppercase; }
    .customer-vat { margin-top: 8px; font-weight: 800; }
    .items, .totals { width: 100%; border-collapse: collapse; }
    .items { margin-top: 10px; }
    th, td { border: 1px solid #222; padding: 6px 5px; }
    th { background: #91c47f; text-align: center; font-weight: 800; }
    .center { text-align: center; }
    .numeric { text-align: right; white-space: nowrap; }
    .summary { display: grid; grid-template-columns: 40% 60%; }
    .signatory { min-height: 53mm; padding: 10px; border: 1px solid #222; border-top: 0; line-height: 1.7; }
    .signatory-title { margin-bottom: 5px; font-weight: 800; }
    .signature-space { width: 30mm; height: 19mm; margin-top: 5px; border: 1px solid #cbd5e1; border-radius: 50%; }
    .totals td { padding: 5px 7px; font-weight: 700; }
    .totals td:first-child { text-align: center; }
    .totals td:last-child { width: 24%; text-align: right; }
    .grand-total td { font-weight: 800; }
    .amount-words, .note { padding: 6px 8px; border: 1px solid #222; border-top: 0; }
    .amount-words { text-align: center; }
    .footer-accent { display: flex; height: 3mm; margin-top: auto; }
    .footer-accent span { flex: 1; background: #1b9a91; }
    .footer-accent span:nth-child(4n + 2) { background: #f0a52e; }
    .footer-accent span:nth-child(4n + 3) { background: #31a669; }
    .footer { margin-top: 2mm; color: #176f7b; font-size: 9px; font-weight: 700; text-align: center; }
    .footer p { margin: 2px; }
    @page { size: A4 portrait; margin: 0; }
    @media print {
      body { background: white; }
      .toolbar { display: none; }
      .page { width: 210mm; height: 297mm; margin: 0; padding: 8mm; overflow: hidden; box-shadow: none; }
      .page-content { min-height: 281mm; }
      tr, .party, .signatory { break-inside: avoid; }
    }
    @media screen and (max-width: 800px) {
      .page { width: 100%; height: auto; margin: 0; padding: 20px; overflow: visible; }
      .page-content { min-height: 0; }
      .brand-header { grid-template-columns: 1fr 2fr; }
      .brand-header > :last-child { display: none; }
      .meta-band, .parties, .summary { grid-template-columns: 1fr; }
      .party + .party { border-top: 1px solid #222; border-left: 0; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
    <button class="close" type="button" onclick="window.close()">Close</button>
  </div>
  <main class="page">
    <div class="page-content">
      <header class="brand-header">
        <div>${logo}</div>
        <div class="invoice-title">Sales Tax Invoice</div>
        <div></div>
      </header>
      <section class="meta-band">
        <div class="meta-title">Sales Tax Invoice</div>
        <table class="meta-table">
          <tbody>
            <tr><td>Sales Invoice No.</td><td>${escapeHtml(invoice.id)}</td></tr>
            <tr><td>Date</td><td>${escapeHtml(invoiceDate)}</td></tr>
            <tr><td>CR Number</td><td>${escapeHtml(company.crNumber || "—")}</td></tr>
            <tr><td>PO Number</td><td>${escapeHtml(invoice.referenceNo || "—")}</td></tr>
          </tbody>
        </table>
      </section>
      <section class="parties">
        <div class="party">
          <div class="party-title">Invoice To:</div>
          <div><b>Company Name:</b> ${escapeHtml(client?.name || invoice.customer || "—")}</div>
          ${contactName ? `<div><b>Contact:</b> ${escapeHtml(contactName)}</div>` : ""}
          ${customerEmail ? `<div><b>Customer Email:</b> ${escapeHtml(customerEmail)}</div>` : ""}
          ${customerPhone ? `<div><b>Contact No.:</b> ${escapeHtml(customerPhone)}</div>` : ""}
          ${customerAddress ? `<div><b>Customer Address:</b> ${escapeHtml(customerAddress)}</div>` : ""}
          ${client?.paymentTerms ? `<div><b>Payment Term:</b> ${escapeHtml(client.paymentTerms)}</div>` : ""}
          ${client?.vatNumber || client?.vatin ? `<div class="customer-vat">Customer VATIN: ${escapeHtml(client.vatNumber || client.vatin)}</div>` : ""}
        </div>
        <div class="party">
          <div class="party-title">Supplier:</div>
          <div><b>${escapeHtml(company.name)}</b></div>
          ${supplierDetails}
        </div>
      </section>
      <table class="items">
        <thead>
          <tr>
            <th>SL</th><th>Description</th><th>Unit Price (${escapeHtml(currency)})</th><th>Quantity</th>
            <th>Discount (${escapeHtml(currency)})</th><th>${escapeHtml(vatColumn)}</th><th>Total (${escapeHtml(currency)})</th>
          </tr>
        </thead>
        <tbody>
          ${lineRows || `<tr><td colspan="7" class="center">${invalid ? "Invoice line details could not be read." : "No invoice line details were saved."}</td></tr>`}
        </tbody>
      </table>
      <section class="summary">
        <div class="signatory">
          <div class="signatory-title">Authorized Signatory</div>
          <div><b>Name:</b> ${escapeHtml(invoice.salesperson || "")}</div>
          <div><b>Position:</b> Authorized Representative</div>
          <div><b>Date:</b> ${escapeHtml(invoiceDate)}</div>
          <div class="signature-space" aria-label="Signature and stamp area"></div>
        </div>
        <table class="totals">
          <tbody>
            <tr><td>Shipment (${escapeHtml(currency)})</td><td>${formatNumber(shipment, company)}</td></tr>
            <tr><td>Net Total (${escapeHtml(currency)})</td><td>${formatNumber(netTotal, company)}</td></tr>
            <tr><td>Discount (${discountPercent.toFixed(2)}%)</td><td>${formatNumber(discount, company)}</td></tr>
            <tr><td>After Discount (${escapeHtml(currency)})</td><td>${formatNumber(afterDiscount, company)}</td></tr>
            <tr><td>Total VAT Amount</td><td>${formatNumber(vatTotal, company)}</td></tr>
            <tr class="grand-total"><td>Grand Total Including VAT (${escapeHtml(currency)})</td><td>${formatNumber(grandTotal, company)}</td></tr>
          </tbody>
        </table>
      </section>
      <div class="amount-words"><b>AMOUNT IN WORDS:</b> ${escapeHtml(amountInWords(grandTotal, currency))}</div>
      ${note ? `<div class="note"><b>Note:</b><br>${escapeHtml(note)}</div>` : ""}
      <div class="footer-accent">${Array.from({ length: 20 }, () => "<span></span>").join("")}</div>
      <footer class="footer">
        <p>${escapeHtml(company.name)}${company.address ? `, ${escapeHtml(company.address)}` : ""}</p>
        <p>${company.contactNo ? `☎ ${escapeHtml(company.contactNo)}　` : ""}${company.email ? `✉ ${escapeHtml(company.email)}　` : ""}${company.website ? `🌐 ${escapeHtml(company.website)}` : ""}</p>
      </footer>
    </div>
  </main>
</body>
</html>`;
}
