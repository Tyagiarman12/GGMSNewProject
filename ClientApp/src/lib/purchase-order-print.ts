import { amountInWords } from "./amount-in-words";
import type { Company } from "../data/mock";

type PurchaseOrderPrintLine = {
  description?: string;
  itemName?: string;
  quantity?: number | string;
  qty?: number | string;
  uom?: string;
  unitPrice?: number | string;
  rate?: number | string;
  amount?: number | string;
  vatPercent?: number | string;
  vatRate?: number | string;
  vatAmt?: number | string;
};

export type PurchaseOrderPrintRecord = {
  id: string;
  purchaseOrderNo?: string;
  purchaseEnquiryId?: string;
  supplierName?: string;
  supplierEmail?: string;
  orderDate?: string;
  remarks?: string;
  itemsJson?: string;
  totalAmount?: number;
  vatAmount?: number;
  grossAmount?: number;
  discountAmount?: number;
  discountValue?: number;
  discountType?: string;
  netAmount?: number;
  termsAndConditions?: string;
  notes?: string;
  status?: string;
};

type PurchaseSupplierPrintRecord = {
  name?: string;
  vatNumber?: string;
  email?: string;
  contactPersonName?: string;
  contactPersonNumber?: string;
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
  return match ? `${match[3]}/${match[2]}/${match[1]}` : date || "—";
};

const readLines = (itemsJson?: string): PurchaseOrderPrintLine[] => {
  if (!itemsJson) return [];
  try {
    const parsed: unknown = JSON.parse(itemsJson);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((line): line is PurchaseOrderPrintLine =>
      typeof line === "object" && line !== null
    );
  } catch {
    return [];
  }
};

export function createPurchaseOrderPrintHtml(
  order: PurchaseOrderPrintRecord,
  company: Company,
  supplier?: PurchaseSupplierPrintRecord
): string {
  const lines = readLines(order.itemsJson);
  const currency = company.currencyCode || company.currency;
  const subtotal = numericValue(order.totalAmount);
  const discount = Math.min(Math.max(numericValue(order.discountAmount), 0), subtotal);
  const taxableAmount = Math.max(subtotal - discount, 0);
  const vat = numericValue(order.vatAmount);
  const grandTotal = numericValue(order.netAmount) || taxableAmount + vat;
  const discountPercent = subtotal > 0 ? discount / subtotal * 100 : 0;
  const lineRows = lines.map((line, index) => {
    const quantity = numericValue(line.quantity ?? line.qty);
    const unitPrice = numericValue(line.unitPrice ?? line.rate);
    const amount = numericValue(line.amount) || quantity * unitPrice;
    return `<tr>
      <td class="center">${index + 1}</td>
      <td>${escapeHtml(line.description || line.itemName || "—")}</td>
      <td class="center">${formatNumber(quantity, company)}</td>
      <td class="center">${escapeHtml(line.uom || "—")}</td>
      <td class="numeric">${formatNumber(unitPrice, company)}</td>
      <td class="numeric">${formatNumber(amount, company)}</td>
    </tr>`;
  }).join("");
  const logoUrl = company.logoUrl?.trim() || "/ggms-logo.png";
  const footer = [
    company.crNumber ? `CR No: ${escapeHtml(company.crNumber)}` : "",
    company.taxNumber ? `VATIN: ${escapeHtml(company.taxNumber)}` : "",
    company.address ? escapeHtml(company.address) : ""
  ].filter(Boolean).join(" | ");
  const supplierName = supplier?.name || order.supplierName || "—";
  const notes = order.notes || order.termsAndConditions || "";
  const reference = order.remarks || "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(order.purchaseOrderNo || order.id)} - Purchase Order</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #e2e8f0; color: #111; font: 10px Arial, sans-serif; }
    .toolbar { position: sticky; top: 0; display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px; background: #0f172a; }
    .toolbar button { border: 0; border-radius: 6px; padding: 9px 14px; color: white; background: #2563eb; font-weight: 700; cursor: pointer; }
    .toolbar .close { background: #475569; }
    .page { width: 210mm; min-height: 297mm; margin: 20px auto; padding: 8mm; background: white; box-shadow: 0 2px 12px #0f172a22; }
    .logo-row { display: flex; align-items: flex-start; justify-content: space-between; min-height: 34mm; }
    .logo { width: 38mm; height: 28mm; object-fit: contain; }
    h1 { margin: 8mm 0 4mm; text-align: center; font-size: 18px; }
    .meta { width: 100%; border-collapse: collapse; }
    .meta td, .items th, .items td, .totals td, .bottom td { border: 1px solid #222; padding: 5px 6px; vertical-align: top; }
    .meta td { width: 33.333%; line-height: 1.35; }
    .items { width: 100%; margin-top: 5mm; border-collapse: collapse; }
    .items th { text-align: center; white-space: nowrap; }
    .items td { line-height: 1.3; }
    .center { text-align: center; }
    .numeric { text-align: right; white-space: nowrap; }
    .summary-wrap { display: flex; justify-content: flex-end; }
    .totals { width: 52%; border-collapse: collapse; }
    .totals td:first-child { text-align: right; }
    .totals td:last-child { width: 34%; text-align: right; white-space: nowrap; }
    .grand-total td { font-weight: 800; }
    .bottom { width: 100%; margin-top: 8mm; border-collapse: collapse; }
    .bottom td { width: 50%; min-height: 32mm; line-height: 1.35; }
    .signature { text-align: center; font-weight: 700; }
    .signature-space { height: 20mm; margin: 3mm auto 0; }
    .footer { margin-top: 2mm; text-align: center; color: #176f7b; font-size: 8px; font-weight: 700; }
    @page { size: A4 portrait; margin: 0; }
    @media print {
      body { background: white; }
      .toolbar { display: none; }
      .page { width: 210mm; min-height: 297mm; margin: 0; box-shadow: none; }
      tr { break-inside: avoid; page-break-inside: avoid; }
    }
    @media screen and (max-width: 800px) {
      .page { width: 100%; min-height: 100vh; margin: 0; }
      .summary-wrap { justify-content: stretch; }
      .totals { width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
    <button class="close" type="button" onclick="window.close()">Close</button>
  </div>
  <main class="page">
    <div class="logo-row">
      <img class="logo" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(company.name)} logo">
      <div></div>
    </div>
    <h1>PURCHASE ORDER</h1>
    <table class="meta"><tbody>
      <tr>
        <td><b>Supplier</b><br><br><b>${escapeHtml(supplierName)}</b><br>${supplier?.email || order.supplierEmail ? escapeHtml(supplier?.email || order.supplierEmail) : ""}${supplier?.vatNumber ? `<br>VAT No: ${escapeHtml(supplier.vatNumber)}` : ""}${supplier?.contactPersonName ? `<br>Contact: ${escapeHtml(supplier.contactPersonName)}` : ""}${supplier?.contactPersonNumber ? `<br>Phone: ${escapeHtml(supplier.contactPersonNumber)}` : ""}</td>
        <td><b>P O No.:</b><br>${escapeHtml(order.purchaseOrderNo || order.id)}<br><br><b>Supplier's Ref./Order</b><br>${escapeHtml(order.purchaseEnquiryId || "—")}</td>
        <td><b>Dated:</b> ${escapeHtml(formatDate(order.orderDate || ""))}<br><br><b>Status:</b> ${escapeHtml(order.status || "Issued")}<br><br><b>Other Reference(s):</b><br>${escapeHtml(reference || "—")}</td>
      </tr>
      <tr>
        <td><b>Buyer Details:</b><br><b>${escapeHtml(company.name)}</b>${company.address ? `<br>${escapeHtml(company.address)}` : ""}${company.crNumber ? `<br>CR No: ${escapeHtml(company.crNumber)}` : ""}${company.taxNumber ? `<br>VATIN: ${escapeHtml(company.taxNumber)}` : ""}${company.email ? `<br>Email: ${escapeHtml(company.email)}` : ""}</td>
        <td><b>Mode/Terms of Payment:</b><br>—</td>
        <td><b>Terms of Delivery:</b><br>${escapeHtml(order.termsAndConditions || "—")}</td>
      </tr>
    </tbody></table>
    <table class="items">
      <thead><tr><th>SR No.</th><th>Description</th><th>Qty</th><th>UOM</th><th>Unit Rate (${escapeHtml(currency)})</th><th>Amount (${escapeHtml(currency)})</th></tr></thead>
      <tbody>${lineRows || `<tr><td colspan="6" class="center">No purchase order items are available.</td></tr>`}</tbody>
    </table>
    <div class="summary-wrap">
      <table class="totals"><tbody>
        <tr><td>Net Total</td><td>${formatNumber(subtotal, company)}</td></tr>
        <tr><td>Discount (${discountPercent.toFixed(2)}%)</td><td>${formatNumber(discount, company)}</td></tr>
        <tr><td>After Discount</td><td>${formatNumber(taxableAmount, company)}</td></tr>
        <tr><td>VAT</td><td>${formatNumber(vat, company)}</td></tr>
        <tr class="grand-total"><td>Grand Total</td><td>${formatNumber(grandTotal, company)}</td></tr>
      </tbody></table>
    </div>
    <table class="bottom"><tbody><tr>
      <td><b>Amount Chargeable (in words)</b><br><b>${escapeHtml(amountInWords(grandTotal, currency))}</b>${notes ? `<br><br><b>Terms / Notes</b><br>${escapeHtml(notes)}` : ""}</td>
      <td class="signature">For ${escapeHtml(company.name)}<br>Authorized Signatory and Stamp<div class="signature-space"></div></td>
    </tr></tbody></table>
    <footer class="footer">${footer}</footer>
  </main>
</body>
</html>`;
}
