"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileSpreadsheet, FileText, Printer, ReceiptText, RotateCcw, Search, TableProperties, X } from "lucide-react";
import type { Company } from "../../data/mock";
import { apiFetch } from "../../lib/api";
import { money } from "../../lib/utils";
import { Badge } from "../../components/ui/badge";
import { Td, Th } from "../../components/ui/table";
import { DataTable, SectionTitle } from "../shared/screen-kit";
import { exportToCSV, exportToPDF } from "../../lib/export";
import { UniversalCustomerSearch } from "../../components/ui/universal-search";
import { salesTypes } from "../shared/domain";
import { createSalesInvoicePrintHtml, type SalesInvoicePrintRecord } from "../../lib/sales-invoice-print";
import { createPurchaseOrderPrintHtml, type PurchaseOrderPrintRecord } from "../../lib/purchase-order-print";

type ReportKind = "basic" | "vat" | "details";

type SalesBasicReportRow = {
  invoiceId: string;
  customer: string;
  dueDate: string;
  salesType: string;
  invoiceStatus: string;
  amountExcludingVat: number;
  vat: number;
  grandTotal: number;
  paid: number;
  balance: number;
  paymentStatus: string;
};

type SalesVatReportRow = {
  invoiceId: string;
  customer: string;
  invoiceDate: string;
  branch: string;
  vatRate: number;
  netSales: number;
  vatOutput: number;
  grossInvoice: number;
};

type SalesDetailsReportRow = {
  invoiceId: string;
  customer: string;
  invoiceDate: string;
  referenceNo: string;
  salesType: string;
  items: string;
  invoiceStatus: string;
  shipmentAmount: number;
  amountExcludingVat: number;
  vat: number;
  grandTotal: number;
  paid: number;
  balance: number;
  paymentStatus: string;
  creator: string;
};

type PurchaseBasicReportRow = {
  id: string;
  purchaseOrderNo: string;
  supplierName: string;
  orderDate: string;
  netAmount: number;
  totalAmount: number;
  vatAmount: number;
  grossAmount: number;
  status: string;
};

type PurchaseVatReportRow = {
  purchaseNo: string;
  purchaseDate: string;
  vendor: string;
  vendorVatNo: string;
  shipment: number;
  totalAmount: number;
  discountAmount: number;
  vatAmount: number;
  netAmount: number;
  vatRate: number;
};

type PurchaseDetailsReportRow = {
  id: string;
  purchaseNo: string;
  purchaseDate: string;
  referenceNo: string;
  supplier: string;
  items: string;
  purchaseStatus: string;
  shipment: number | null;
  amountExcludingVat: number;
  vat: number;
  grandTotal: number;
  paid: number | null;
  balance: number | null;
  paymentStatus: string;
  creator: string;
};

type SupplierOption = {
  id: string;
  name: string;
};

const invoiceStatuses = ["Draft", "Sent", "Open", "Due", "Partially Paid", "Paid", "Overdue", "Cancelled", "Void"];

export function ReportsPage({ activeCompany, kind }: { activeCompany: Company; kind: "sales" | "purchase" }) {
  const [activeReport, setActiveReport] = useState<ReportKind>("basic");
  const [basicSalesRows, setBasicSalesRows] = useState<SalesBasicReportRow[]>([]);
  const [basicSalesLoading, setBasicSalesLoading] = useState(false);
  const [basicSalesError, setBasicSalesError] = useState("");
  const [hasSearchedBasicSales, setHasSearchedBasicSales] = useState(false);
  const basicSalesRequestId = useRef(0);
  const [purchaseBasicRows, setPurchaseBasicRows] = useState<PurchaseBasicReportRow[]>([]);
  const [purchaseBasicLoading, setPurchaseBasicLoading] = useState(false);
  const [purchaseBasicError, setPurchaseBasicError] = useState("");
  const [hasSearchedPurchaseBasic, setHasSearchedPurchaseBasic] = useState(false);
  const purchaseBasicRequestId = useRef(0);
  const [salesDetailsRows, setSalesDetailsRows] = useState<SalesDetailsReportRow[]>([]);
  const [salesDetailsLoading, setSalesDetailsLoading] = useState(false);
  const [salesDetailsError, setSalesDetailsError] = useState("");
  const [hasSearchedSalesDetails, setHasSearchedSalesDetails] = useState(false);
  const [salesDetailsTimeline, setSalesDetailsTimeline] = useState("all");
  const salesDetailsRequestId = useRef(0);
  const [salesVatRows, setSalesVatRows] = useState<SalesVatReportRow[]>([]);
  const [salesVatLoading, setSalesVatLoading] = useState(false);
  const [salesVatError, setSalesVatError] = useState("");
  const [hasSearchedSalesVat, setHasSearchedSalesVat] = useState(false);
  const salesVatRequestId = useRef(0);
  const [purchaseVatRows, setPurchaseVatRows] = useState<PurchaseVatReportRow[]>([]);
  const [purchaseVatLoading, setPurchaseVatLoading] = useState(false);
  const [purchaseVatError, setPurchaseVatError] = useState("");
  const [hasSearchedPurchaseVat, setHasSearchedPurchaseVat] = useState(false);
  const purchaseVatRequestId = useRef(0);
  const [purchaseDetailsRows, setPurchaseDetailsRows] = useState<PurchaseDetailsReportRow[]>([]);
  const [purchaseDetailsLoading, setPurchaseDetailsLoading] = useState(false);
  const [purchaseDetailsError, setPurchaseDetailsError] = useState("");
  const [hasSearchedPurchaseDetails, setHasSearchedPurchaseDetails] = useState(false);
  const purchaseDetailsRequestId = useRef(0);
  const [clients, setClients] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [companyRecords, setCompanyRecords] = useState<Company[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [error, setError] = useState("");
  const [salesFilters, setSalesFilters] = useState({
    code: "",
    tax: "all",
    status: "all",
    customer: "all",
    product: "all",
    saleType: "all",
    timeline: "range",
    from: "2026-12-01",
    to: "2026-12-31"
  });
  const [salesVatFilters, setSalesVatFilters] = useState({
    from: "2026-01-01",
    to: "2026-12-31",
    vat: "all",
    branch: "all"
  });
  const [purchaseVatFilters, setPurchaseVatFilters] = useState({
    from: "2026-01-01",
    to: "2026-12-31",
    vat: "all",
    branch: "all"
  });
  const [purchaseBasicFilters, setPurchaseBasicFilters] = useState({
    code: "",
    tax: "all",
    status: "all",
    supplier: "all",
    product: "all",
    timeline: "range",
    from: "2026-01-01",
    to: "2026-12-31"
  });
  const [purchaseDetailFilters, setPurchaseDetailFilters] = useState({
    code: "",
    tax: "all",
    status: "all",
    supplier: "all",
    product: "all",
    timeline: "range",
    from: "2026-12-01",
    to: "2026-12-31"
  });

  useEffect(() => {
    let active = true;
    setError("");

    const salesRequest = Promise.all([
      apiFetch<any>(`api/Clients?companyId=${encodeURIComponent(activeCompany.id)}&paginate=false`),
      apiFetch<any[]>(`api/Products?companyId=${encodeURIComponent(activeCompany.id)}`),
      apiFetch<Company[]>("api/Companies")
    ]);
    const purchaseRequest = Promise.all([
      apiFetch<any[]>(`api/PurchaseOrders?companyId=${encodeURIComponent(activeCompany.id)}`),
      apiFetch<any[]>(`api/Products?companyId=${encodeURIComponent(activeCompany.id)}`),
      apiFetch<SupplierOption[]>(`api/Suppliers?companyId=${encodeURIComponent(activeCompany.id)}&paginate=false`),
      apiFetch<Company[]>("api/Companies")
    ]);

    (kind === "sales" ? salesRequest : purchaseRequest)
      .then((data: any[]) => {
        if (!active) return;
        if (kind === "sales") {
          const clientData = data[0];
          setClients(Array.isArray(clientData?.items) ? clientData.items : Array.isArray(clientData) ? clientData : []);
          setProducts(data[1] || []);
          setCompanyRecords(data[2] || []);
        } else {
          setPurchaseOrders(data[0] || []);
          setProducts(data[1] || []);
          setSuppliers(data[2] || []);
          setCompanyRecords(data[3] || []);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load report data.");
      });

    return () => {
      active = false;
    };
  }, [activeCompany.id, activeCompany.branch, kind]);

  useEffect(() => {
    basicSalesRequestId.current += 1;
    purchaseBasicRequestId.current += 1;
    salesVatRequestId.current += 1;
    purchaseVatRequestId.current += 1;
    salesDetailsRequestId.current += 1;
    purchaseDetailsRequestId.current += 1;
    setBasicSalesRows([]);
    setPurchaseBasicRows([]);
    setSalesVatRows([]);
    setPurchaseVatRows([]);
    setSalesDetailsRows([]);
    setPurchaseDetailsRows([]);
    setBasicSalesError("");
    setPurchaseBasicError("");
    setSalesVatError("");
    setPurchaseVatError("");
    setSalesDetailsError("");
    setPurchaseDetailsError("");
    setHasSearchedBasicSales(false);
    setHasSearchedPurchaseBasic(false);
    setHasSearchedSalesVat(false);
    setHasSearchedPurchaseVat(false);
    setHasSearchedSalesDetails(false);
    setHasSearchedPurchaseDetails(false);
    setBasicSalesLoading(false);
    setPurchaseBasicLoading(false);
    setSalesVatLoading(false);
    setPurchaseVatLoading(false);
    setSalesDetailsLoading(false);
    setPurchaseDetailsLoading(false);
  }, [activeCompany.id, kind]);

  const productOptions = useMemo(
    () => products.filter((product) => product.name).sort((a, b) => String(a.name).localeCompare(String(b.name))),
    [products]
  );
  const branchOptions = useMemo(
    () => Array.from(new Set(companyRecords.map((company) => company.branch?.trim()).filter((branch): branch is string => Boolean(branch))))
      .sort((a, b) => a.localeCompare(b)),
    [companyRecords]
  );

  const searchBasicSalesReport = async (filters: typeof salesFilters) => {
    const requestId = ++basicSalesRequestId.current;
    setHasSearchedBasicSales(true);
    setBasicSalesLoading(true);
    setBasicSalesError("");
    setBasicSalesRows([]);

    const params = new URLSearchParams({
      companyId: activeCompany.id,
      code: filters.code,
      tax: filters.tax,
      status: filters.status,
      customer: filters.customer,
      product: filters.product,
      saleType: filters.saleType,
      timeline: filters.timeline,
      from: filters.from,
      to: filters.to
    });

    try {
      const rows = await apiFetch<SalesBasicReportRow[]>(`api/Reports/sales/basic?${params.toString()}`);
      if (requestId === basicSalesRequestId.current) setBasicSalesRows(rows || []);
    } catch (err) {
      if (requestId === basicSalesRequestId.current) {
        setBasicSalesError(err instanceof Error ? err.message : "Unable to search sales records.");
      }
    } finally {
      if (requestId === basicSalesRequestId.current) setBasicSalesLoading(false);
    }
  };

  const searchSalesVatReport = async (filters: typeof salesVatFilters) => {
    const requestId = ++salesVatRequestId.current;
    setHasSearchedSalesVat(true);
    setSalesVatLoading(true);
    setSalesVatError("");
    setSalesVatRows([]);

    const params = new URLSearchParams({
      companyId: activeCompany.id,
      from: filters.from,
      to: filters.to,
      vat: filters.vat,
      branch: filters.branch
    });

    try {
      const rows = await apiFetch<SalesVatReportRow[]>(`api/Reports/sales/vat?${params.toString()}`);
      if (requestId === salesVatRequestId.current) setSalesVatRows(rows || []);
    } catch (err) {
      if (requestId === salesVatRequestId.current) {
        setSalesVatError(err instanceof Error ? err.message : "Unable to load sales VAT report.");
      }
    } finally {
      if (requestId === salesVatRequestId.current) setSalesVatLoading(false);
    }
  };

  const searchPurchaseVatReport = async (filters: typeof purchaseVatFilters) => {
    const requestId = ++purchaseVatRequestId.current;
    setHasSearchedPurchaseVat(true);
    setPurchaseVatLoading(true);
    setPurchaseVatError("");
    setPurchaseVatRows([]);

    const params = new URLSearchParams({
      companyId: activeCompany.id,
      from: filters.from,
      to: filters.to,
      vat: filters.vat,
      branch: filters.branch
    });

    try {
      const rows = await apiFetch<PurchaseVatReportRow[]>(`api/Reports/purchase/vat?${params.toString()}`);
      if (requestId === purchaseVatRequestId.current) setPurchaseVatRows(rows || []);
    } catch (err) {
      if (requestId === purchaseVatRequestId.current) {
        setPurchaseVatError(err instanceof Error ? err.message : "Unable to load purchase VAT report.");
      }
    } finally {
      if (requestId === purchaseVatRequestId.current) setPurchaseVatLoading(false);
    }
  };

  const searchSalesDetailsReport = async (filters: typeof salesFilters) => {
    const requestId = ++salesDetailsRequestId.current;
    setHasSearchedSalesDetails(true);
    setSalesDetailsLoading(true);
    setSalesDetailsError("");
    setSalesDetailsRows([]);

    const params = new URLSearchParams({
      companyId: activeCompany.id,
      code: filters.code,
      tax: filters.tax,
      status: filters.status,
      customer: filters.customer,
      product: filters.product,
      saleType: filters.saleType,
      timeline: filters.timeline,
      from: filters.from,
      to: filters.to
    });

    try {
      const rows = await apiFetch<SalesDetailsReportRow[]>(`api/Reports/sales/details?${params.toString()}`);
      if (requestId === salesDetailsRequestId.current) setSalesDetailsRows(rows || []);
    } catch (err) {
      if (requestId === salesDetailsRequestId.current) {
        setSalesDetailsError(err instanceof Error ? err.message : "Unable to search sales detail records.");
      }
    } finally {
      if (requestId === salesDetailsRequestId.current) setSalesDetailsLoading(false);
    }
  };

  const searchPurchaseBasicReport = async (filters: typeof purchaseBasicFilters) => {
    const requestId = ++purchaseBasicRequestId.current;
    setHasSearchedPurchaseBasic(true);
    setPurchaseBasicLoading(true);
    setPurchaseBasicError("");
    setPurchaseBasicRows([]);

    const params = new URLSearchParams({
      companyId: activeCompany.id,
      code: filters.code,
      tax: filters.tax,
      status: filters.status,
      supplier: filters.supplier,
      product: filters.product,
      timeline: filters.timeline,
      from: filters.from,
      to: filters.to
    });

    try {
      const rows = await apiFetch<PurchaseBasicReportRow[]>(`api/Reports/purchase/basic?${params.toString()}`);
      if (requestId === purchaseBasicRequestId.current) setPurchaseBasicRows(rows || []);
    } catch (err) {
      if (requestId === purchaseBasicRequestId.current) {
        setPurchaseBasicError(err instanceof Error ? err.message : "Unable to search purchase records.");
      }
    } finally {
      if (requestId === purchaseBasicRequestId.current) setPurchaseBasicLoading(false);
    }
  };

  const searchPurchaseDetailsReport = async (filters: typeof purchaseDetailFilters) => {
    const requestId = ++purchaseDetailsRequestId.current;
    setHasSearchedPurchaseDetails(true);
    setPurchaseDetailsLoading(true);
    setPurchaseDetailsError("");
    setPurchaseDetailsRows([]);

    const params = new URLSearchParams({
      companyId: activeCompany.id,
      code: filters.code,
      tax: filters.tax,
      status: filters.status,
      supplier: filters.supplier,
      product: filters.product,
      timeline: filters.timeline,
      from: filters.from,
      to: filters.to
    });

    try {
      const rows = await apiFetch<PurchaseDetailsReportRow[]>(`api/Reports/purchase/details?${params.toString()}`);
      if (requestId === purchaseDetailsRequestId.current) setPurchaseDetailsRows(rows || []);
    } catch (err) {
      if (requestId === purchaseDetailsRequestId.current) {
        setPurchaseDetailsError(err instanceof Error ? err.message : "Unable to search purchase detail records.");
      }
    } finally {
      if (requestId === purchaseDetailsRequestId.current) setPurchaseDetailsLoading(false);
    }
  };

  const openSalesInvoicePrintView = async (invoiceId: string) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      window.alert("Allow pop-ups for this site to open the invoice.");
      return;
    }

    printWindow.document.write("<!doctype html><html><head><title>Loading invoice...</title></head><body>Loading invoice...</body></html>");
    printWindow.document.close();

    try {
      const invoices = await apiFetch<SalesInvoicePrintRecord[]>(
        `api/Invoices?companyId=${encodeURIComponent(activeCompany.id)}`
      );
      const invoice = invoices.find((item) => item.id === invoiceId);
      if (!invoice) {
        throw new Error(`Invoice ${invoiceId} was not found for this company.`);
      }

      const client = clients.find((item) =>
        item.id === invoice.customer || item.name?.toLowerCase() === invoice.customer?.toLowerCase()
      );

      if (!printWindow.closed) {
        const fitInvoiceToPage = () => {
          const page = printWindow.document.querySelector<HTMLElement>(".page");
          const content = printWindow.document.querySelector<HTMLElement>(".page-content");
          if (!page || !content) return;

          content.style.width = "100%";
          content.style.transform = "none";
          const pageStyles = printWindow.getComputedStyle(page);
          const padding = Number.parseFloat(pageStyles.paddingTop) + Number.parseFloat(pageStyles.paddingBottom);
          const availableHeight = page.clientHeight - padding;
          const scale = Math.min(1, availableHeight / content.scrollHeight);
          if (scale < 1) {
            content.style.width = `${100 / scale}%`;
            content.style.transform = `scale(${scale})`;
          }
        };
        printWindow.addEventListener("beforeprint", fitInvoiceToPage);
        printWindow.addEventListener("load", () => {
          if (!printWindow.closed) {
            fitInvoiceToPage();
            printWindow.focus();
            printWindow.print();
          }
        }, { once: true });
        printWindow.document.open();
        printWindow.document.write(createSalesInvoicePrintHtml(invoice, activeCompany, client));
        printWindow.document.close();
      }
    } catch (error) {
      if (!printWindow.closed) {
        printWindow.document.open();
        printWindow.document.write("<!doctype html><html><head><title>Invoice unavailable</title></head><body></body></html>");
        const message = printWindow.document.createElement("p");
        message.textContent = error instanceof Error ? error.message : "Unable to open the invoice.";
        message.style.cssText = "font:16px Arial,sans-serif;color:#b91c1c;padding:24px";
        printWindow.document.body.append(message);
        printWindow.document.close();
      }
    }
  };

  const openPurchaseOrderPrintView = async (purchaseOrderIdOrNo: string) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      window.alert("Allow pop-ups for this site to open the purchase order.");
      return;
    }

    printWindow.document.write("<!doctype html><html><head><title>Loading purchase order...</title></head><body>Loading purchase order...</body></html>");
    printWindow.document.close();

    try {
      let order = purchaseOrders.find((item) =>
        item.id === purchaseOrderIdOrNo || item.purchaseOrderNo === purchaseOrderIdOrNo
      ) as PurchaseOrderPrintRecord | undefined;
      if (!order) {
        const orders = await apiFetch<PurchaseOrderPrintRecord[]>(
          `api/PurchaseOrders?companyId=${encodeURIComponent(activeCompany.id)}`
        );
        order = orders.find((item) =>
          item.id === purchaseOrderIdOrNo || item.purchaseOrderNo === purchaseOrderIdOrNo
        );
      }
      if (!order) {
        throw new Error(`Purchase order ${purchaseOrderIdOrNo} was not found for this company.`);
      }

      const currentOrder = await apiFetch<PurchaseOrderPrintRecord>(
        `api/PurchaseOrders/${encodeURIComponent(order.id)}`
      );
      const supplier = suppliers.find((item) =>
        item.name?.toLowerCase() === currentOrder.supplierName?.toLowerCase()
      );

      if (!printWindow.closed) {
        printWindow.addEventListener("load", () => {
          if (!printWindow.closed) {
            printWindow.focus();
            printWindow.print();
          }
        }, { once: true });
        printWindow.document.open();
        printWindow.document.write(createPurchaseOrderPrintHtml(currentOrder, activeCompany, supplier));
        printWindow.document.close();
      }
    } catch (error) {
      if (!printWindow.closed) {
        printWindow.document.open();
        printWindow.document.write("<!doctype html><html><head><title>Purchase order unavailable</title></head><body></body></html>");
        const message = printWindow.document.createElement("p");
        message.textContent = error instanceof Error ? error.message : "Unable to open the purchase order.";
        message.style.cssText = "font:16px Arial,sans-serif;color:#b91c1c;padding:24px";
        printWindow.document.body.append(message);
        printWindow.document.close();
      }
    }
  };

  const salesDetailsTotals = useMemo(() => salesDetailsRows.reduce((totals, row) => ({
    shipmentAmount: totals.shipmentAmount + row.shipmentAmount,
    amountExcludingVat: totals.amountExcludingVat + row.amountExcludingVat,
    vat: totals.vat + row.vat,
    grandTotal: totals.grandTotal + row.grandTotal,
    paid: totals.paid + row.paid,
    balance: totals.balance + row.balance
  }), {
    shipmentAmount: 0,
    amountExcludingVat: 0,
    vat: 0,
    grandTotal: 0,
    paid: 0,
    balance: 0
  }), [salesDetailsRows]);

  const purchaseVatTotals = useMemo(() => purchaseVatRows.reduce((totals, row) => ({
    shipment: totals.shipment + row.shipment,
    totalAmount: totals.totalAmount + row.totalAmount,
    discountAmount: totals.discountAmount + row.discountAmount,
    vatAmount: totals.vatAmount + row.vatAmount,
    netAmount: totals.netAmount + row.netAmount
  }), {
    shipment: 0,
    totalAmount: 0,
    discountAmount: 0,
    vatAmount: 0,
    netAmount: 0
  }), [purchaseVatRows]);

  const purchaseDetailsTotals = useMemo(() => purchaseDetailsRows.reduce((totals, row) => ({
    amountExcludingVat: totals.amountExcludingVat + row.amountExcludingVat,
    vat: totals.vat + row.vat,
    grandTotal: totals.grandTotal + row.grandTotal
  }), {
    amountExcludingVat: 0,
    vat: 0,
    grandTotal: 0
  }), [purchaseDetailsRows]);

  const supplierOptions = useMemo(
    () => Array.from(new Set(suppliers.map((supplier) => supplier.name?.trim()).filter((name): name is string => Boolean(name))))
      .sort((a, b) => a.localeCompare(b)),
    [suppliers]
  );

  const purchaseBasicTotals = useMemo(() => purchaseBasicRows.reduce((totals, order) => {
    const netAmount = Number(order.netAmount || order.totalAmount || 0);
    const vatAmount = Number(order.vatAmount || 0);
    return {
      netAmount: totals.netAmount + netAmount,
      vatAmount: totals.vatAmount + vatAmount,
      grossAmount: totals.grossAmount + Number(order.grossAmount || (netAmount + vatAmount))
    };
  }, {
    netAmount: 0,
    vatAmount: 0,
    grossAmount: 0
  }), [purchaseBasicRows]);

  const reportTabs: Array<{ id: ReportKind; label: string; icon: typeof FileText }> = [
    { id: "basic", label: "Basic Reporting", icon: TableProperties },
    { id: "vat", label: "VAT Report", icon: ReceiptText },
    { id: "details", label: "Details Report", icon: FileText }
  ];

  const title = kind === "sales" ? "Sales Reports" : "Purchase Reports";

  return (
    <div className="space-y-4">
      <SectionTitle
        title={title}
        subtitle={kind === "sales" ? "Review sales invoices, VAT output, and invoice line details." : "Review supplier bills, VAT input, and purchase order line details."}
      />

      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {reportTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveReport(tab.id)}
              className={`flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
                activeReport === tab.id
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>
      ) : null}

      {activeReport === "basic" && (
        kind === "sales" ? (
          <div className="space-y-4">
            <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between rounded-t-2xl bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-4">
                <h3 className="text-base font-extrabold text-white">Sale Basic Report</h3>
                {hasSearchedBasicSales ? <Badge className="border-white/20 bg-white/15 text-white">{basicSalesRows.length} records</Badge> : null}
              </div>

              <div className="p-5">
                {basicSalesError ? (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {basicSalesError}
                  </div>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Invoice No</span>
                    <input
                      value={salesFilters.code}
                      onChange={(event) => setSalesFilters((current) => ({ ...current, code: event.target.value }))}
                      className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
                      placeholder="Search..."
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Order Tax (%)</span>
                    <select value={salesFilters.tax} onChange={(event) => setSalesFilters((current) => ({ ...current, tax: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">
                      <option value="all">All Tax</option>
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Status</span>
                    <select value={salesFilters.status} onChange={(event) => setSalesFilters((current) => ({ ...current, status: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">
                      <option value="all">All Status</option>
                      {invoiceStatuses.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Customer</span>
                    <UniversalCustomerSearch
                      clients={clients}
                      selectedCustomer={salesFilters.customer === "all" ? "" : salesFilters.customer}
                      onSelectCustomer={(customer) => setSalesFilters((current) => ({ ...current, customer: customer || "all" }))}
                      placeholder="Search by name, code, email..."
                      includeAllOption
                      allOptionLabel="All Customers"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Products</span>
                    <select value={salesFilters.product} onChange={(event) => setSalesFilters((current) => ({ ...current, product: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">
                      <option value="all">All Products</option>
                      {productOptions.map((product) => <option key={product.id} value={product.name}>{product.name}</option>)}
                    </select>
                  </label>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-[1.1fr_0.8fr_1fr_1fr_auto] xl:grid-cols-[1.1fr_0.8fr_1fr_1fr_1fr_1fr]">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Sale Type</span>
                    <select value={salesFilters.saleType} onChange={(event) => setSalesFilters((current) => ({ ...current, saleType: event.target.value }))} className="h-11 w-full rounded-lg border border-sky-400 px-3 text-sm text-slate-800 outline-none ring-2 ring-sky-100">
                      <option value="all">All Sale Types</option>
                      {salesTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Timeline</span>
                    <select value={salesFilters.timeline} onChange={(event) => setSalesFilters((current) => ({ ...current, timeline: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500">
                      <option value="range">Range</option>
                      <option value="all">All Dates</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">From</span>
                    <input type="date" value={salesFilters.from} disabled={salesFilters.timeline === "all"} onChange={(event) => setSalesFilters((current) => ({ ...current, from: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none disabled:bg-slate-100" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">To</span>
                    <input type="date" value={salesFilters.to} disabled={salesFilters.timeline === "all"} onChange={(event) => setSalesFilters((current) => ({ ...current, to: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none disabled:bg-slate-100" />
                  </label>
                  <button type="button" disabled={basicSalesLoading} onClick={() => { void searchBasicSalesReport(salesFilters); }} className="mt-6 flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
                    <Search className="h-4 w-4" /> {basicSalesLoading ? "Searching..." : "Search"}
                  </button>
                  <button type="button" onClick={() => {
                    const reset = { code: "", tax: "all", status: "all", customer: "all", product: "all", saleType: "all", timeline: "range", from: "2026-12-01", to: "2026-12-31" };
                    setSalesFilters(reset);
                    void searchBasicSalesReport(reset);
                  }} className="mt-6 flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-500 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-rose-600">
                    <RotateCcw className="h-4 w-4" /> Reset
                  </button>
                </div>
              </div>
            </section>

            {hasSearchedBasicSales ? <div className="space-y-3">
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => window.print()} className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700">
                  <Printer className="h-4 w-4" /> Print
                </button>
                <button type="button" onClick={() => exportToPDF("Basic Sales Report", basicSalesRows.map((row, index) => ({
                  ...row,
                  sl: index + 1,
                  amountExcludingVat: money(row.amountExcludingVat, activeCompany.currency),
                  vat: money(row.vat, activeCompany.currency),
                  grandTotal: money(row.grandTotal, activeCompany.currency),
                  paid: money(row.paid, activeCompany.currency),
                  balance: money(row.balance, activeCompany.currency)
                })), ["SR No", "Invoice", "Customer", "Due Date", "Sale Type", "Amount (Excl. VAT)", "VAT", "Grand Total", "Paid", "Balance", "Invoice Status", "Payment Status"], ["sl", "invoiceId", "customer", "dueDate", "salesType", "amountExcludingVat", "vat", "grandTotal", "paid", "balance", "invoiceStatus", "paymentStatus"])} className="flex h-10 items-center gap-2 rounded-lg bg-cyan-600 px-4 text-sm font-bold text-white hover:bg-cyan-700">
                  <FileText className="h-4 w-4" /> PDF
                </button>
                <button type="button" onClick={() => exportToCSV(basicSalesRows.map((row, index) => ({ ...row, sl: index + 1 })), ["SR No", "Invoice", "Customer", "Due Date", "Sale Type", "Amount (Excl. VAT)", "VAT", "Grand Total", "Paid", "Balance", "Invoice Status", "Payment Status"], ["sl", "invoiceId", "customer", "dueDate", "salesType", "amountExcludingVat", "vat", "grandTotal", "paid", "balance", "invoiceStatus", "paymentStatus"], "basic-sales-report")} className="flex h-10 items-center gap-2 rounded-lg bg-slate-600 px-4 text-sm font-bold text-white hover:bg-slate-700">
                  <FileSpreadsheet className="h-4 w-4" /> Excel
                </button>
              </div>
              <div className="report-print-area">
              <DataTable title="Basic Sales Report" action="">
                <thead><tr><Th>SR No</Th><Th>Invoice</Th><Th>Customer</Th><Th>Due date</Th><Th>Sale type</Th><Th>Amount (Excl. VAT)</Th><Th>VAT</Th><Th>Grand total</Th><Th>Paid</Th><Th>Balance</Th><Th>Invoice status</Th><Th>Payment status</Th></tr></thead>
                <tbody>
                  {basicSalesLoading && basicSalesRows.length === 0 ? (
                    <tr><Td colSpan={12} className="py-10 text-center text-slate-400">Searching sales records...</Td></tr>
                  ) : null}
                  {basicSalesRows.map((item, index) => (
                    <tr key={item.invoiceId}>
                      <Td>{index + 1}</Td>
                      <Td className="whitespace-nowrap"><a href="#invoice" onClick={(event) => { event.preventDefault(); void openSalesInvoicePrintView(item.invoiceId); }} className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900">{item.invoiceId}</a></Td>
                      <Td>{item.customer}</Td>
                      <Td className="whitespace-nowrap">{item.dueDate || "-"}</Td>
                      <Td>{item.salesType}</Td>
                      <Td className="whitespace-nowrap">{money(item.amountExcludingVat, activeCompany.currency)}</Td>
                      <Td className="whitespace-nowrap">{money(item.vat, activeCompany.currency)}</Td>
                      <Td className="whitespace-nowrap">{money(item.grandTotal, activeCompany.currency)}</Td>
                      <Td className="whitespace-nowrap">{money(item.paid, activeCompany.currency)}</Td>
                      <Td className="whitespace-nowrap">{money(item.balance, activeCompany.currency)}</Td>
                      <Td><Badge variant="info">{item.invoiceStatus}</Badge></Td>
                      <Td><Badge variant={item.paymentStatus === "Paid" ? "success" : item.paymentStatus === "Partially Paid" ? "info" : "warning"}>{item.paymentStatus}</Badge></Td>
                    </tr>
                  ))}
                  {!basicSalesLoading && basicSalesRows.length === 0 && !basicSalesError ? (
                    <tr><Td colSpan={12} className="py-10 text-center text-slate-400">No sales records match the selected filters.</Td></tr>
                  ) : null}
                </tbody>
              </DataTable>
              </div>
            </div> : null}
          </div>
        ) : (
          <div className="space-y-4">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-4">
                <h3 className="text-base font-extrabold text-white">Purchase Basic Report</h3>
                {hasSearchedPurchaseBasic ? <Badge className="border-white/20 bg-white/15 text-white">{purchaseBasicRows.length} records</Badge> : null}
              </div>
              <div className="p-5">
                {purchaseBasicError ? (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {purchaseBasicError}
                  </div>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Code/Reference No</span>
                    <input
                      value={purchaseBasicFilters.code}
                      onChange={(event) => setPurchaseBasicFilters((current) => ({ ...current, code: event.target.value }))}
                      className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
                      placeholder="Search purchase order..."
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Order Tax (%)</span>
                    <select value={purchaseBasicFilters.tax} onChange={(event) => setPurchaseBasicFilters((current) => ({ ...current, tax: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Tax</option>
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Status</span>
                    <select value={purchaseBasicFilters.status} onChange={(event) => setPurchaseBasicFilters((current) => ({ ...current, status: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Status</option>
                      {Array.from(new Set(purchaseOrders.map((order) => String(order.status || "")).filter(Boolean))).sort().map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Supplier</span>
                    <select value={purchaseBasicFilters.supplier} onChange={(event) => setPurchaseBasicFilters((current) => ({ ...current, supplier: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Supplier</option>
                      {supplierOptions.map((supplier) => <option key={supplier} value={supplier}>{supplier}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Products</span>
                    <select value={purchaseBasicFilters.product} onChange={(event) => setPurchaseBasicFilters((current) => ({ ...current, product: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Products</option>
                      {productOptions.map((product) => <option key={product.id} value={product.name}>{product.name}</option>)}
                    </select>
                  </label>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-[110px_184px_184px_1fr_1fr] xl:items-end">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Timeline</span>
                    <select value={purchaseBasicFilters.timeline} onChange={(event) => setPurchaseBasicFilters((current) => ({ ...current, timeline: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="range">Range</option>
                      <option value="all">All Dates</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">From</span>
                    <input type="date" value={purchaseBasicFilters.from} disabled={purchaseBasicFilters.timeline === "all"} onChange={(event) => setPurchaseBasicFilters((current) => ({ ...current, from: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none disabled:bg-slate-100" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">To</span>
                    <input type="date" value={purchaseBasicFilters.to} disabled={purchaseBasicFilters.timeline === "all"} onChange={(event) => setPurchaseBasicFilters((current) => ({ ...current, to: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none disabled:bg-slate-100" />
                  </label>
                  <button type="button" disabled={purchaseBasicLoading} onClick={() => { void searchPurchaseBasicReport(purchaseBasicFilters); }} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
                    <Search className="h-4 w-4" /> {purchaseBasicLoading ? "Searching..." : "Search"}
                  </button>
                  <button type="button" onClick={() => {
                    const reset = { code: "", tax: "all", status: "all", supplier: "all", product: "all", timeline: "range", from: "2026-01-01", to: "2026-12-31" };
                    setPurchaseBasicFilters(reset);
                    void searchPurchaseBasicReport(reset);
                  }} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-500 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-rose-600">
                    <RotateCcw className="h-4 w-4" /> Reset
                  </button>
                </div>
              </div>
            </section>

            {hasSearchedPurchaseBasic ? (
              <div className="space-y-3">
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => window.print()} className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700">
                    <Printer className="h-4 w-4" /> Print
                  </button>
                  <button type="button" onClick={() => exportToPDF("Basic Purchase Report", purchaseBasicRows.map((order, index) => ({
                    ...order,
                    sl: index + 1,
                    netAmount: money(Number(order.netAmount || order.totalAmount || 0), activeCompany.currency),
                    vatAmount: money(Number(order.vatAmount || 0), activeCompany.currency),
                    grossAmount: money(Number(order.grossAmount || (Number(order.netAmount || order.totalAmount || 0) + Number(order.vatAmount || 0))), activeCompany.currency)
                  })), ["SR No.", "Purchase Order", "Supplier", "Order Date", "Net Amount", "VAT", "Gross Amount", "Status"], ["sl", "purchaseOrderNo", "supplierName", "orderDate", "netAmount", "vatAmount", "grossAmount", "status"])} className="flex h-10 items-center gap-2 rounded-lg bg-cyan-600 px-4 text-sm font-bold text-white hover:bg-cyan-700">
                    <FileText className="h-4 w-4" /> PDF
                  </button>
                  <button type="button" onClick={() => exportToCSV(purchaseBasicRows.map((order, index) => {
                    const netAmount = Number(order.netAmount || order.totalAmount || 0);
                    const vatAmount = Number(order.vatAmount || 0);
                    return {
                      ...order,
                      sl: index + 1,
                      netAmount,
                      vatAmount,
                      grossAmount: Number(order.grossAmount || (netAmount + vatAmount))
                    };
                  }), ["SR No.", "Purchase Order", "Supplier", "Order Date", "Net Amount", "VAT", "Gross Amount", "Status"], ["sl", "purchaseOrderNo", "supplierName", "orderDate", "netAmount", "vatAmount", "grossAmount", "status"], "basic-purchase-report")} className="flex h-10 items-center gap-2 rounded-lg bg-slate-600 px-4 text-sm font-bold text-white hover:bg-slate-700">
                    <FileSpreadsheet className="h-4 w-4" /> Excel
                  </button>
                </div>
                <div className="report-print-area">
                <DataTable title="Basic Purchase Report" action="">
                  <thead><tr><Th>SR No.</Th><Th>Purchase Order</Th><Th>Supplier</Th><Th>Order date</Th><Th>Net amount</Th><Th>VAT</Th><Th>Gross amount</Th><Th>Status</Th></tr></thead>
                  <tbody>
                    {purchaseBasicLoading && purchaseBasicRows.length === 0 ? (
                      <tr><Td colSpan={8} className="py-10 text-center text-slate-400">Searching purchase records...</Td></tr>
                    ) : null}
                    {purchaseBasicRows.map((order, index) => (
                      <tr key={order.id}>
                        <Td>{index + 1}</Td>
                        <Td className="whitespace-nowrap"><a href="#purchase-order" onClick={(event) => { event.preventDefault(); void openPurchaseOrderPrintView(order.id); }} className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900">{order.purchaseOrderNo || order.id}</a></Td>
                        <Td>{order.supplierName}</Td>
                        <Td className="whitespace-nowrap">{order.orderDate || "-"}</Td>
                        <Td className="whitespace-nowrap">{money(Number(order.netAmount || order.totalAmount || 0), activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(Number(order.vatAmount || 0), activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(Number(order.grossAmount || (Number(order.netAmount || order.totalAmount || 0) + Number(order.vatAmount || 0))), activeCompany.currency)}</Td>
                        <Td><Badge variant="warning">{order.status}</Badge></Td>
                      </tr>
                    ))}
                    {!purchaseBasicLoading && purchaseBasicRows.length === 0 && !purchaseBasicError ? (
                      <tr><Td colSpan={8} className="py-10 text-center text-slate-400">No purchase records match the selected filters.</Td></tr>
                    ) : null}
                    {purchaseBasicRows.length > 0 ? (
                      <tr className="bg-slate-100 font-bold">
                        <Td colSpan={4} className="text-right">Total</Td>
                        <Td>{money(purchaseBasicTotals.netAmount, activeCompany.currency)}</Td>
                        <Td>{money(purchaseBasicTotals.vatAmount, activeCompany.currency)}</Td>
                        <Td>{money(purchaseBasicTotals.grossAmount, activeCompany.currency)}</Td>
                        <Td></Td>
                      </tr>
                    ) : null}
                  </tbody>
                </DataTable>
                </div>
              </div>
            ) : null}
          </div>
        )
      )}

      {activeReport === "vat" && (
        kind === "sales" ? (
          <div className="space-y-4">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-4">
                <h3 className="text-base font-extrabold text-white">Sales VAT Report</h3>
              </div>
              <div className="p-5">
                {salesVatError ? (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {salesVatError}
                  </div>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">From Date</span>
                    <input type="date" value={salesVatFilters.from} onChange={(event) => setSalesVatFilters((current) => ({ ...current, from: event.target.value }))} className="h-12 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">To Date</span>
                    <input type="date" value={salesVatFilters.to} onChange={(event) => setSalesVatFilters((current) => ({ ...current, to: event.target.value }))} className="h-12 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Vat %</span>
                    <select value={salesVatFilters.vat} onChange={(event) => setSalesVatFilters((current) => ({ ...current, vat: event.target.value }))} className="h-12 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">
                      <option value="all">All VAT %</option>
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Branch</span>
                    <select value={salesVatFilters.branch} onChange={(event) => setSalesVatFilters((current) => ({ ...current, branch: event.target.value }))} className="h-12 w-full rounded-lg border border-sky-400 px-3 text-sm text-slate-800 outline-none ring-2 ring-sky-100">
                      <option value="all">All Branches</option>
                      {branchOptions.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
                    </select>
                  </label>
                </div>

                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button type="button" disabled={salesVatLoading} onClick={() => { void searchSalesVatReport(salesVatFilters); }} className="flex h-11 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
                    <Search className="h-4 w-4" /> {salesVatLoading ? "Loading..." : "Show Report"}
                  </button>
                  <button type="button" onClick={() => window.print()} className="flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-blue-700">
                    <Printer className="h-4 w-4" /> Print
                  </button>
                  <button type="button" onClick={() => exportToPDF("Sales VAT Report", salesVatRows.map((row, index) => ({
                    ...row,
                    srNo: index + 1,
                    vatRate: `${row.vatRate.toFixed(0)}%`,
                    netSales: money(row.netSales, activeCompany.currency),
                    vatOutput: money(row.vatOutput, activeCompany.currency),
                    grossInvoice: money(row.grossInvoice, activeCompany.currency)
                  })), ["SR No", "Invoice", "Customer", "Invoice Date", "VAT %", "Net Sales", "VAT Output", "Gross Invoice"], ["srNo", "invoiceId", "customer", "invoiceDate", "vatRate", "netSales", "vatOutput", "grossInvoice"])} className="flex h-11 items-center gap-2 rounded-lg bg-cyan-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-cyan-700">
                    <FileText className="h-4 w-4" /> PDF
                  </button>
                  <button type="button" onClick={() => exportToCSV(salesVatRows.map((row, index) => ({ ...row, srNo: index + 1, vatRate: `${row.vatRate.toFixed(0)}%` })), ["SR No", "Invoice", "Customer", "Invoice Date", "VAT %", "Net Sales", "VAT Output", "Gross Invoice"], ["srNo", "invoiceId", "customer", "invoiceDate", "vatRate", "netSales", "vatOutput", "grossInvoice"], "sales-vat-report")} className="flex h-11 items-center gap-2 rounded-lg bg-slate-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-slate-700">
                    <FileSpreadsheet className="h-4 w-4" /> Excel
                  </button>
                  <button type="button" onClick={() => {
                    const reset = { from: "2026-01-01", to: "2026-12-31", vat: "all", branch: "all" };
                    setSalesVatFilters(reset);
                    void searchSalesVatReport(reset);
                  }} className="flex h-11 items-center gap-2 rounded-lg bg-rose-500 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-rose-600">
                    <X className="h-4 w-4" /> Cancel
                  </button>
                </div>
              </div>
            </section>

            {hasSearchedSalesVat ? <div className="report-print-area"><DataTable title={`Sales VAT Report (${salesVatRows.length} records)`} action="">
              <thead><tr><Th>SR No</Th><Th>Invoice</Th><Th>Customer</Th><Th>Invoice date</Th><Th>VAT %</Th><Th>Net sales</Th><Th>VAT output</Th><Th>Gross invoice</Th></tr></thead>
              <tbody>
                {salesVatLoading && salesVatRows.length === 0 ? (
                  <tr><Td colSpan={8} className="py-10 text-center text-slate-400">Loading sales VAT report...</Td></tr>
                ) : null}
                {salesVatRows.map((item, index) => (
                  <tr key={`${item.invoiceId}-${item.vatRate}-${index}`}>
                    <Td>{index + 1}</Td>
                    <Td className="whitespace-nowrap"><a href="#invoice" onClick={(event) => { event.preventDefault(); void openSalesInvoicePrintView(item.invoiceId); }} className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900">{item.invoiceId}</a></Td>
                    <Td>{item.customer}</Td>
                    <Td className="whitespace-nowrap">{item.invoiceDate}</Td>
                    <Td>{item.vatRate.toFixed(0)}%</Td>
                    <Td>{money(item.netSales, activeCompany.currency)}</Td>
                    <Td>{money(item.vatOutput, activeCompany.currency)}</Td>
                    <Td>{money(item.grossInvoice, activeCompany.currency)}</Td>
                  </tr>
                ))}
                {!salesVatLoading && salesVatRows.length === 0 && !salesVatError ? (
                  <tr><Td colSpan={8} className="py-10 text-center text-slate-400">No VAT records match the selected filters.</Td></tr>
                ) : null}
              </tbody>
            </DataTable></div> : null}
          </div>
        ) : (
          <div className="space-y-4">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-4">
                <h3 className="text-base font-extrabold text-white">Purchase VAT Report</h3>
              </div>
              <div className="p-5">
                {purchaseVatError ? (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {purchaseVatError}
                  </div>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">From Date</span>
                    <input type="date" value={purchaseVatFilters.from} onChange={(event) => setPurchaseVatFilters((current) => ({ ...current, from: event.target.value }))} className="h-12 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">To Date</span>
                    <input type="date" value={purchaseVatFilters.to} onChange={(event) => setPurchaseVatFilters((current) => ({ ...current, to: event.target.value }))} className="h-12 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Vat %</span>
                    <select value={purchaseVatFilters.vat} onChange={(event) => setPurchaseVatFilters((current) => ({ ...current, vat: event.target.value }))} className="h-12 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">
                      <option value="all">All VAT %</option>
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Branch</span>
                    <select value={purchaseVatFilters.branch} onChange={(event) => setPurchaseVatFilters((current) => ({ ...current, branch: event.target.value }))} className="h-12 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">
                      <option value="all">All Branches</option>
                      {branchOptions.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
                    </select>
                  </label>
                </div>

                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button type="button" disabled={purchaseVatLoading} onClick={() => { void searchPurchaseVatReport(purchaseVatFilters); }} className="flex h-11 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
                    <Search className="h-4 w-4" /> {purchaseVatLoading ? "Loading..." : "Show Report"}
                  </button>
                  <button type="button" onClick={() => window.print()} className="flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-blue-700">
                    <Printer className="h-4 w-4" /> Print
                  </button>
                  <button type="button" onClick={() => exportToPDF("Purchase VAT Report", purchaseVatRows.map((row, index) => ({
                    ...row,
                    sl: index + 1,
                    vatRate: `${row.vatRate.toFixed(0)}%`,
                    shipment: money(row.shipment, activeCompany.currency),
                    totalAmount: money(row.totalAmount, activeCompany.currency),
                    discountAmount: money(row.discountAmount, activeCompany.currency),
                    vatAmount: money(row.vatAmount, activeCompany.currency),
                    netAmount: money(row.netAmount, activeCompany.currency)
                  })), ["SR No.", "Purchase No", "Purchase Date", "Vendor", "Vendor VAT No", "Shipment", "Total Amount", "Discount Amount", "VAT Amount", "Net Amount"], ["sl", "purchaseNo", "purchaseDate", "vendor", "vendorVatNo", "shipment", "totalAmount", "discountAmount", "vatAmount", "netAmount"])} className="flex h-11 items-center gap-2 rounded-lg bg-cyan-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-cyan-700">
                    <FileText className="h-4 w-4" /> PDF
                  </button>
                  <button type="button" onClick={() => exportToCSV(purchaseVatRows.map((row, index) => ({ ...row, sl: index + 1, vatRate: `${row.vatRate.toFixed(0)}%` })), ["SR No.", "Purchase No", "Purchase Date", "Vendor", "Vendor VAT No", "Shipment", "Total Amount", "Discount Amount", "VAT Amount", "Net Amount"], ["sl", "purchaseNo", "purchaseDate", "vendor", "vendorVatNo", "shipment", "totalAmount", "discountAmount", "vatAmount", "netAmount"], "purchase-vat-report")} className="flex h-11 items-center gap-2 rounded-lg bg-slate-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-slate-700">
                    <FileSpreadsheet className="h-4 w-4" /> Excel
                  </button>
                  <button type="button" onClick={() => {
                    const reset = { from: "2026-01-01", to: "2026-12-31", vat: "all", branch: "all" };
                    setPurchaseVatFilters(reset);
                    void searchPurchaseVatReport(reset);
                  }} className="flex h-11 items-center gap-2 rounded-lg bg-rose-500 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-rose-600">
                    <X className="h-4 w-4" /> Cancel
                  </button>
                </div>

                {hasSearchedPurchaseVat ? (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                      <span className="font-bold text-slate-700">Total Amount</span>
                      <span className="font-extrabold text-slate-900">{money(purchaseVatTotals.totalAmount, activeCompany.currency)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                      <span className="font-bold text-slate-700">Total VAT Amount</span>
                      <span className="font-extrabold text-slate-900">{money(purchaseVatTotals.vatAmount, activeCompany.currency)}</span>
                    </div>
                  </div>
                ) : null}
              </div>
            </section>

            {hasSearchedPurchaseVat ? (
              <div className="report-print-area">
              <DataTable title={`Purchase VAT Report (${purchaseVatRows.length} records)`} action="">
                <thead><tr><Th>SR No.</Th><Th>Purchase No</Th><Th>Purchase Date</Th><Th>Vendor</Th><Th>Vendor VAT No</Th><Th>Shipment</Th><Th>Total Amount</Th><Th>Discount Amount</Th><Th>VAT Amount</Th><Th>Net Amount</Th></tr></thead>
                <tbody>
                  {purchaseVatLoading && purchaseVatRows.length === 0 ? (
                    <tr><Td colSpan={10} className="py-10 text-center text-slate-400">Loading purchase VAT report...</Td></tr>
                  ) : null}
                  {purchaseVatRows.map((item, index) => (
                    <tr key={`${item.purchaseNo}-${index}`}>
                      <Td>{index + 1}</Td>
                      <Td className="whitespace-nowrap"><a href="#purchase-order" onClick={(event) => { event.preventDefault(); void openPurchaseOrderPrintView(item.purchaseNo); }} className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900">{item.purchaseNo}</a></Td>
                      <Td className="whitespace-nowrap">{item.purchaseDate || "-"}</Td>
                      <Td>{item.vendor}</Td>
                      <Td className="whitespace-nowrap">{item.vendorVatNo || "-"}</Td>
                      <Td className="whitespace-nowrap">{money(item.shipment, activeCompany.currency)}</Td>
                      <Td className="whitespace-nowrap">{money(item.totalAmount, activeCompany.currency)}</Td>
                      <Td className="whitespace-nowrap">{money(item.discountAmount, activeCompany.currency)}</Td>
                      <Td className="whitespace-nowrap">{money(item.vatAmount, activeCompany.currency)}</Td>
                      <Td className="whitespace-nowrap">{money(item.netAmount, activeCompany.currency)}</Td>
                    </tr>
                  ))}
                  {!purchaseVatLoading && purchaseVatRows.length === 0 && !purchaseVatError ? (
                    <tr><Td colSpan={10} className="py-10 text-center text-slate-400">No purchase VAT records match the selected filters.</Td></tr>
                  ) : null}
                  {purchaseVatRows.length > 0 ? (
                    <tr className="bg-slate-100 font-bold">
                      <Td colSpan={5} className="text-right">Total</Td>
                      <Td>{money(purchaseVatTotals.shipment, activeCompany.currency)}</Td>
                      <Td>{money(purchaseVatTotals.totalAmount, activeCompany.currency)}</Td>
                      <Td>{money(purchaseVatTotals.discountAmount, activeCompany.currency)}</Td>
                      <Td>{money(purchaseVatTotals.vatAmount, activeCompany.currency)}</Td>
                      <Td>{money(purchaseVatTotals.netAmount, activeCompany.currency)}</Td>
                    </tr>
                  ) : null}
                </tbody>
              </DataTable>
              </div>
            ) : null}
          </div>
        )
      )}

      {activeReport === "details" && (
        kind === "sales" ? (
          <div className="space-y-4">
            <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between rounded-t-2xl bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-4">
                <h3 className="text-base font-extrabold text-white">Sale Detail Report</h3>
                {hasSearchedSalesDetails ? <Badge className="border-white/20 bg-white/15 text-white">{salesDetailsRows.length} records</Badge> : null}
              </div>
              <div className="p-5">
                {salesDetailsError ? (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {salesDetailsError}
                  </div>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Sale No / Reference</span>
                    <input
                      value={salesFilters.code}
                      onChange={(event) => setSalesFilters((current) => ({ ...current, code: event.target.value }))}
                      className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
                      placeholder="Search sale no or reference..."
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Order Tax (%)</span>
                    <select value={salesFilters.tax} onChange={(event) => setSalesFilters((current) => ({ ...current, tax: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Tax</option>
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Status</span>
                    <select value={salesFilters.status} onChange={(event) => setSalesFilters((current) => ({ ...current, status: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Status</option>
                      {invoiceStatuses.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Customer</span>
                    <UniversalCustomerSearch
                      clients={clients}
                      selectedCustomer={salesFilters.customer === "all" ? "" : salesFilters.customer}
                      onSelectCustomer={(customer) => setSalesFilters((current) => ({ ...current, customer: customer || "all" }))}
                      placeholder="Search by name, code, email..."
                      includeAllOption
                      allOptionLabel="All Customers"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Products</span>
                    <select value={salesFilters.product} onChange={(event) => setSalesFilters((current) => ({ ...current, product: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Products</option>
                      {productOptions.map((product) => <option key={product.id} value={product.name}>{product.name}</option>)}
                    </select>
                  </label>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-[1.1fr_0.8fr_1fr_1fr_auto] xl:grid-cols-[1.1fr_0.8fr_1fr_1fr_1fr_1fr]">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Sale Type</span>
                    <select value={salesFilters.saleType} onChange={(event) => setSalesFilters((current) => ({ ...current, saleType: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Sale Types</option>
                      {salesTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Timeline</span>
                    <select value={salesDetailsTimeline} onChange={(event) => setSalesDetailsTimeline(event.target.value)} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="range">Range</option>
                      <option value="all">All Dates</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">From</span>
                    <input type="date" value={salesDetailsTimeline === "all" ? "" : salesFilters.from} disabled={salesDetailsTimeline === "all"} onChange={(event) => setSalesFilters((current) => ({ ...current, from: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none disabled:bg-slate-100" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">To</span>
                    <input type="date" value={salesDetailsTimeline === "all" ? "" : salesFilters.to} disabled={salesDetailsTimeline === "all"} onChange={(event) => setSalesFilters((current) => ({ ...current, to: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none disabled:bg-slate-100" />
                  </label>
                  <button type="button" disabled={salesDetailsLoading} onClick={() => { void searchSalesDetailsReport({ ...salesFilters, timeline: salesDetailsTimeline }); }} className="mt-6 flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
                    <Search className="h-4 w-4" /> {salesDetailsLoading ? "Searching..." : "Search"}
                  </button>
                  <button type="button" onClick={() => {
                    const reset = { code: "", tax: "all", status: "all", customer: "all", product: "all", saleType: "all", timeline: "range", from: "2026-12-01", to: "2026-12-31" };
                    setSalesFilters(reset);
                    setSalesDetailsTimeline("all");
                    void searchSalesDetailsReport({ ...reset, timeline: "all" });
                  }} className="mt-6 flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-500 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-rose-600">
                    <RotateCcw className="h-4 w-4" /> Reset
                  </button>
                </div>
              </div>
            </section>

            {hasSearchedSalesDetails ? (
              <div className="space-y-3">
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => window.print()} className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700">
                    <Printer className="h-4 w-4" /> Print
                  </button>
                  <button type="button" onClick={() => exportToPDF("Sales Details Report", salesDetailsRows.map((row, index) => ({
                    ...row,
                    sl: index + 1,
                    shipmentAmount: money(row.shipmentAmount, activeCompany.currency),
                    amountExcludingVat: money(row.amountExcludingVat, activeCompany.currency),
                    vat: money(row.vat, activeCompany.currency),
                    grandTotal: money(row.grandTotal, activeCompany.currency),
                    paid: money(row.paid, activeCompany.currency),
                    balance: money(row.balance, activeCompany.currency)
                  })), ["SR No", "Date", "Sale No", "Reference", "Customer", "Sale Type", "Items", "Sale Status", "Shipment", "Amount (Excl. VAT)", "VAT", "Grand Total (Incl. VAT)", "Paid", "Balance", "Payment Status", "Creator"], ["sl", "invoiceDate", "invoiceId", "referenceNo", "customer", "salesType", "items", "invoiceStatus", "shipmentAmount", "amountExcludingVat", "vat", "grandTotal", "paid", "balance", "paymentStatus", "creator"])} className="flex h-10 items-center gap-2 rounded-lg bg-cyan-600 px-4 text-sm font-bold text-white hover:bg-cyan-700">
                    <FileText className="h-4 w-4" /> PDF
                  </button>
                  <button type="button" onClick={() => exportToCSV(salesDetailsRows.map((row, index) => ({ ...row, sl: index + 1 })), ["SR No", "Date", "Sale No", "Reference", "Customer", "Sale Type", "Items", "Sale Status", "Shipment", "Amount (Excl. VAT)", "VAT", "Grand Total (Incl. VAT)", "Paid", "Balance", "Payment Status", "Creator"], ["sl", "invoiceDate", "invoiceId", "referenceNo", "customer", "salesType", "items", "invoiceStatus", "shipmentAmount", "amountExcludingVat", "vat", "grandTotal", "paid", "balance", "paymentStatus", "creator"], "sales-details-report")} className="flex h-10 items-center gap-2 rounded-lg bg-slate-600 px-4 text-sm font-bold text-white hover:bg-slate-700">
                    <FileSpreadsheet className="h-4 w-4" /> Excel
                  </button>
                </div>
                <div className="report-print-area report-details-print-area">
                <DataTable title={`Sales Details Report (${salesDetailsRows.length} records)`} action="" tableClassName="report-details-table">
                  <colgroup>
                    <col style={{ width: "4%" }} /><col style={{ width: "6%" }} /><col style={{ width: "7%" }} /><col style={{ width: "6%" }} />
                    <col style={{ width: "8%" }} /><col style={{ width: "5%" }} /><col style={{ width: "12%" }} /><col style={{ width: "6%" }} />
                    <col style={{ width: "5%" }} /><col style={{ width: "6%" }} /><col style={{ width: "4%" }} /><col style={{ width: "7%" }} />
                    <col style={{ width: "5%" }} /><col style={{ width: "5%" }} /><col style={{ width: "7%" }} /><col style={{ width: "7%" }} />
                  </colgroup>
                  <thead><tr><Th>SR No</Th><Th>Date</Th><Th>Sale No</Th><Th>Reference</Th><Th>Customer</Th><Th>Sale Type</Th><Th>Items</Th><Th>Sale Status</Th><Th>Shipment</Th><Th>Amount (Excl. VAT)</Th><Th>VAT</Th><Th>Grand Total (Incl. VAT)</Th><Th>Paid</Th><Th>Balance</Th><Th>Payment Status</Th><Th>Creator</Th></tr></thead>
                  <tbody>
                    {salesDetailsLoading && salesDetailsRows.length === 0 ? (
                      <tr><Td colSpan={16} className="py-10 text-center text-slate-400">Searching sales detail records...</Td></tr>
                    ) : null}
                    {salesDetailsRows.map((row, index) => (
                      <tr key={row.invoiceId}>
                        <Td>{index + 1}</Td>
                        <Td className="whitespace-nowrap">{row.invoiceDate || "-"}</Td>
                        <Td className="whitespace-nowrap"><a href="#invoice" onClick={(event) => { event.preventDefault(); void openSalesInvoicePrintView(row.invoiceId); }} className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900">{row.invoiceId}</a></Td>
                        <Td>{row.referenceNo || "-"}</Td>
                        <Td>{row.customer}</Td>
                        <Td>{row.salesType}</Td>
                        <Td className="min-w-60">{row.items}</Td>
                        <Td><Badge variant="info">{row.invoiceStatus || "Pending"}</Badge></Td>
                        <Td className="whitespace-nowrap">{money(row.shipmentAmount, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(row.amountExcludingVat, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(row.vat, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(row.grandTotal, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(row.paid, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(row.balance, activeCompany.currency)}</Td>
                        <Td><Badge variant={row.paymentStatus === "Paid" ? "success" : row.paymentStatus === "Partially Paid" ? "info" : "warning"}>{row.paymentStatus}</Badge></Td>
                        <Td>{row.creator || "-"}</Td>
                      </tr>
                    ))}
                    {!salesDetailsLoading && salesDetailsRows.length === 0 && !salesDetailsError ? (
                      <tr><Td colSpan={16} className="py-10 text-center text-slate-400">No sales records match the selected filters.</Td></tr>
                    ) : null}
                    {salesDetailsRows.length > 0 ? (
                      <tr className="bg-slate-100 font-bold">
                        <Td colSpan={8} className="text-right">Total</Td>
                        <Td>{money(salesDetailsTotals.shipmentAmount, activeCompany.currency)}</Td>
                        <Td>{money(salesDetailsTotals.amountExcludingVat, activeCompany.currency)}</Td>
                        <Td>{money(salesDetailsTotals.vat, activeCompany.currency)}</Td>
                        <Td>{money(salesDetailsTotals.grandTotal, activeCompany.currency)}</Td>
                        <Td>{money(salesDetailsTotals.paid, activeCompany.currency)}</Td>
                        <Td>{money(salesDetailsTotals.balance, activeCompany.currency)}</Td>
                        <Td colSpan={2}></Td>
                      </tr>
                    ) : null}
                  </tbody>
                </DataTable>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-4">
                <h3 className="text-base font-extrabold text-white">Purchase Detail Report</h3>
                {hasSearchedPurchaseDetails ? <Badge className="border-white/20 bg-white/15 text-white">{purchaseDetailsRows.length} records</Badge> : null}
              </div>
              <div className="p-5">
                {purchaseDetailsError ? (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {purchaseDetailsError}
                  </div>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Code/Reference No</span>
                    <input
                      value={purchaseDetailFilters.code}
                      onChange={(event) => setPurchaseDetailFilters((current) => ({ ...current, code: event.target.value }))}
                      className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
                      placeholder="Search purchase order..."
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Order Tax (%)</span>
                    <select value={purchaseDetailFilters.tax} onChange={(event) => setPurchaseDetailFilters((current) => ({ ...current, tax: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Tax</option>
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Status</span>
                    <select value={purchaseDetailFilters.status} onChange={(event) => setPurchaseDetailFilters((current) => ({ ...current, status: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Status</option>
                      {Array.from(new Set(purchaseOrders.map((order) => String(order.status || "")).filter(Boolean))).sort().map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Supplier</span>
                    <select value={purchaseDetailFilters.supplier} onChange={(event) => setPurchaseDetailFilters((current) => ({ ...current, supplier: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Supplier</option>
                      {supplierOptions.map((supplier) => <option key={supplier} value={supplier}>{supplier}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Products</span>
                    <select value={purchaseDetailFilters.product} onChange={(event) => setPurchaseDetailFilters((current) => ({ ...current, product: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="all">All Products</option>
                      {productOptions.map((product) => <option key={product.id} value={product.name}>{product.name}</option>)}
                    </select>
                  </label>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-[110px_184px_184px_1fr_1fr] xl:items-end">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">Timeline</span>
                    <select value={purchaseDetailFilters.timeline} onChange={(event) => setPurchaseDetailFilters((current) => ({ ...current, timeline: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-sky-500">
                      <option value="range">Range</option>
                      <option value="all">All Dates</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">From</span>
                    <input type="date" value={purchaseDetailFilters.from} disabled={purchaseDetailFilters.timeline === "all"} onChange={(event) => setPurchaseDetailFilters((current) => ({ ...current, from: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none disabled:bg-slate-100" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-800">To</span>
                    <input type="date" value={purchaseDetailFilters.to} disabled={purchaseDetailFilters.timeline === "all"} onChange={(event) => setPurchaseDetailFilters((current) => ({ ...current, to: event.target.value }))} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none disabled:bg-slate-100" />
                  </label>
                  <button type="button" disabled={purchaseDetailsLoading} onClick={() => { void searchPurchaseDetailsReport(purchaseDetailFilters); }} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
                    <Search className="h-4 w-4" /> {purchaseDetailsLoading ? "Searching..." : "Search"}
                  </button>
                  <button type="button" onClick={() => {
                    const reset = { code: "", tax: "all", status: "all", supplier: "all", product: "all", timeline: "range", from: "2026-12-01", to: "2026-12-31" };
                    setPurchaseDetailFilters(reset);
                    void searchPurchaseDetailsReport(reset);
                  }} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-500 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-rose-600">
                    <RotateCcw className="h-4 w-4" /> Reset
                  </button>
                </div>
              </div>
            </section>

            {hasSearchedPurchaseDetails ? (
              <div className="space-y-3">
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => window.print()} className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700">
                    <Printer className="h-4 w-4" /> Print
                  </button>
                  <button type="button" onClick={() => exportToPDF("Purchase Details Report", purchaseDetailsRows.map((row, index) => ({
                    ...row,
                    sl: index + 1,
                    shipment: row.shipment === null ? "-" : money(row.shipment, activeCompany.currency),
                    amountExcludingVat: money(row.amountExcludingVat, activeCompany.currency),
                    vat: money(row.vat, activeCompany.currency),
                    grandTotal: money(row.grandTotal, activeCompany.currency),
                    paid: row.paid === null ? "-" : money(row.paid, activeCompany.currency),
                    balance: row.balance === null ? "-" : money(row.balance, activeCompany.currency)
                  })), ["SR No.", "Date", "Purchase No", "Reference", "Supplier", "Items", "Purchase Status", "Shipment", "Amount (Excl. VAT)", "VAT", "Grand Total (Incl. VAT)", "Paid", "Balance", "Payment Status", "Creator"], ["sl", "purchaseDate", "purchaseNo", "referenceNo", "supplier", "items", "purchaseStatus", "shipment", "amountExcludingVat", "vat", "grandTotal", "paid", "balance", "paymentStatus", "creator"])} className="flex h-10 items-center gap-2 rounded-lg bg-cyan-600 px-4 text-sm font-bold text-white hover:bg-cyan-700">
                    <FileText className="h-4 w-4" /> PDF
                  </button>
                  <button type="button" onClick={() => exportToCSV(purchaseDetailsRows.map((row, index) => ({ ...row, sl: index + 1 })), ["SR No.", "Date", "Purchase No", "Reference", "Supplier", "Items", "Purchase Status", "Shipment", "Amount (Excl. VAT)", "VAT", "Grand Total (Incl. VAT)", "Paid", "Balance", "Payment Status", "Creator"], ["sl", "purchaseDate", "purchaseNo", "referenceNo", "supplier", "items", "purchaseStatus", "shipment", "amountExcludingVat", "vat", "grandTotal", "paid", "balance", "paymentStatus", "creator"], "purchase-details-report")} className="flex h-10 items-center gap-2 rounded-lg bg-slate-600 px-4 text-sm font-bold text-white hover:bg-slate-700">
                    <FileSpreadsheet className="h-4 w-4" /> Excel
                  </button>
                </div>
                <div className="report-print-area report-details-print-area">
                <DataTable title={`Purchase Details Report (${purchaseDetailsRows.length} records)`} action="" tableClassName="report-details-table">
                  <colgroup>
                    <col style={{ width: "4%" }} /><col style={{ width: "6%" }} /><col style={{ width: "7%" }} /><col style={{ width: "7%" }} />
                    <col style={{ width: "9%" }} /><col style={{ width: "13%" }} /><col style={{ width: "8%" }} /><col style={{ width: "5%" }} />
                    <col style={{ width: "6%" }} /><col style={{ width: "4%" }} /><col style={{ width: "7%" }} /><col style={{ width: "5%" }} />
                    <col style={{ width: "5%" }} /><col style={{ width: "8%" }} /><col style={{ width: "6%" }} />
                  </colgroup>
                  <thead><tr><Th>SR No.</Th><Th>Date</Th><Th>Purchase No</Th><Th>Reference</Th><Th>Supplier</Th><Th>Items</Th><Th>Purchase Status</Th><Th>Shipment</Th><Th>Amount (Excl. VAT)</Th><Th>VAT</Th><Th>Grand Total (Incl. VAT)</Th><Th>Paid</Th><Th>Balance</Th><Th>Payment Status</Th><Th>Creator</Th></tr></thead>
                  <tbody>
                    {purchaseDetailsLoading && purchaseDetailsRows.length === 0 ? (
                      <tr><Td colSpan={15} className="py-10 text-center text-slate-400">Searching purchase detail records...</Td></tr>
                    ) : null}
                    {purchaseDetailsRows.map((row, index) => (
                      <tr key={row.id}>
                        <Td>{index + 1}</Td>
                        <Td className="whitespace-nowrap">{row.purchaseDate || "-"}</Td>
                        <Td className="whitespace-nowrap"><a href="#purchase-order" onClick={(event) => { event.preventDefault(); void openPurchaseOrderPrintView(row.id); }} className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900">{row.purchaseNo || "-"}</a></Td>
                        <Td>{row.referenceNo || "-"}</Td>
                        <Td>{row.supplier || "-"}</Td>
                        <Td className="min-w-60">{row.items || "-"}</Td>
                        <Td><Badge variant="info">{row.purchaseStatus || "Pending"}</Badge></Td>
                        <Td className="whitespace-nowrap">{row.shipment === null ? "-" : money(row.shipment, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(row.amountExcludingVat, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(row.vat, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{money(row.grandTotal, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{row.paid === null ? "-" : money(row.paid, activeCompany.currency)}</Td>
                        <Td className="whitespace-nowrap">{row.balance === null ? "-" : money(row.balance, activeCompany.currency)}</Td>
                        <Td><Badge variant={row.paymentStatus === "Paid" ? "success" : row.paymentStatus === "Partially Paid" ? "info" : "warning"}>{row.paymentStatus}</Badge></Td>
                        <Td>{row.creator || "-"}</Td>
                      </tr>
                    ))}
                    {!purchaseDetailsLoading && purchaseDetailsRows.length === 0 && !purchaseDetailsError ? (
                      <tr><Td colSpan={15} className="py-10 text-center text-slate-400">No purchase records match the selected filters.</Td></tr>
                    ) : null}
                    {purchaseDetailsRows.length > 0 ? (
                      <tr className="bg-slate-100 font-bold">
                        <Td colSpan={7} className="text-right">Total</Td>
                        <Td>-</Td>
                        <Td>{money(purchaseDetailsTotals.amountExcludingVat, activeCompany.currency)}</Td>
                        <Td>{money(purchaseDetailsTotals.vat, activeCompany.currency)}</Td>
                        <Td>{money(purchaseDetailsTotals.grandTotal, activeCompany.currency)}</Td>
                        <Td>-</Td>
                        <Td>-</Td>
                        <Td colSpan={2}></Td>
                      </tr>
                    ) : null}
                  </tbody>
                </DataTable>
                </div>
              </div>
            ) : null}
          </div>
        )
      )}
    </div>
  );
}
