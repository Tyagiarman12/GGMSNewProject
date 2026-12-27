"use client";

import { useEffect, useMemo, useState } from "react";
import { FileSpreadsheet, FileText, Printer, RotateCcw, Search } from "lucide-react";
import type { Company } from "../../data/mock";
import { apiFetch } from "../../lib/api";
import { money } from "../../lib/utils";
import { exportToCSV, exportToPDF } from "../../lib/export";
import { VoucherDetailsModal } from "./finance-entities-page";
import type {
  CostCentreItem,
  EntryTypeItem,
  JournalEntryRecord,
  LedgerItem,
  ProfitCentreItem,
} from "../shared/domain";

type Filters = {
  search: string;
  profitCentre: string;
  costCentre: string;
  ledger: string;
  entryType: string;
  fiscalYear: string;
  timeline: "range" | "all";
  from: string;
  to: string;
};

type LedgerRow = {
  entryCode: string;
  entryType: string;
  fiscalYear: string;
  ledgerCode: string;
  ledgerName: string;
  profitCentre: string;
  costCentre: string;
  notes: string;
  debit: number;
  credit: number;
  previousBalance: number;
  runningBalance: number;
};

type LedgerReportResult = {
  entryCode: string;
  entryType: string;
  fiscalYear: string;
  profitCentre: string;
  costCentre: string;
  ledgerCode: string;
  ledgerName: string;
  debit: number;
  credit: number;
  notes: string;
  previousBalance: number;
  runningBalance: number;
};

const initialFilters = (): Filters => ({
  search: "",
  profitCentre: "all",
  costCentre: "all",
  ledger: "all",
  entryType: "all",
  fiscalYear: `${new Date().getFullYear()}-${String(new Date().getFullYear() + 1).slice(-2)}`,
  timeline: "range",
  from: `${new Date().getFullYear()}-01-01`,
  to: `${new Date().getFullYear()}-12-31`,
});

const fiscalYearLabel = (value: string) => value.split(" (")[0];

export function GeneralLedgerReportPage({ activeCompany }: { activeCompany: Company }) {
  const [ledgers, setLedgers] = useState<LedgerItem[]>([]);
  const [entryTypes, setEntryTypes] = useState<EntryTypeItem[]>([]);
  const [costCentres, setCostCentres] = useState<CostCentreItem[]>([]);
  const [profitCentres, setProfitCentres] = useState<ProfitCentreItem[]>([]);
  const [entries, setEntries] = useState<JournalEntryRecord[]>([]);
  const [reportEntries, setReportEntries] = useState<LedgerReportResult[]>([]);
  const [selectedVoucher, setSelectedVoucher] = useState<JournalEntryRecord | null>(null);
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState<Filters | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const companyId = encodeURIComponent(activeCompany.id);
    const requestOptions: RequestInit = { headers: { "X-Company-ID": activeCompany.id } };
    Promise.all([
      apiFetch<LedgerItem[]>(`api/FinanceEntities/ledgers?companyId=${companyId}`, requestOptions),
      apiFetch<EntryTypeItem[]>(`api/FinanceEntities/entry-types?companyId=${companyId}`, requestOptions),
      apiFetch<CostCentreItem[]>(`api/FinanceEntities/cost-centres?companyId=${companyId}`, requestOptions),
      apiFetch<ProfitCentreItem[]>(`api/FinanceEntities/profit-centres?companyId=${companyId}`, requestOptions),
      apiFetch<JournalEntryRecord[]>(`api/FinanceEntities/entries?companyId=${companyId}`, requestOptions),
    ]).then(([ledgerData, typeData, costData, profitData, entryData]) => {
      if (!active) return;
      setLedgers(ledgerData || []);
      setEntryTypes(typeData || []);
      setCostCentres(costData || []);
      setProfitCentres(profitData || []);
      setEntries(entryData || []);
      if (entryData?.length) {
        const latestFiscalYear = entryData[0].fiscalYear;
        const initialFiscalYear = initialFilters().fiscalYear;
        if (latestFiscalYear) {
          setFilters((current) => current.fiscalYear === initialFiscalYear
            ? { ...current, fiscalYear: latestFiscalYear }
            : current);
        }
      }
    }).catch((fetchError: unknown) => {
      if (active) setError(fetchError instanceof Error ? fetchError.message : "Unable to load ledger report data.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [activeCompany.id]);

  const fiscalYears = useMemo(() => {
    const years = entries
      .map((entry) => entry.fiscalYear)
      .filter((year, index, allYears) => Boolean(year) && allYears.indexOf(year) === index);
    if (!years.includes(filters.fiscalYear)) years.unshift(filters.fiscalYear);
    return years;
  }, [entries, filters.fiscalYear]);

  const reportRows = useMemo(() => {
    if (!appliedFilters) return [];
    return reportEntries.map((row) => ({
      entryCode: row.entryCode,
      entryType: row.entryType || "—",
      fiscalYear: row.fiscalYear,
      ledgerCode: row.ledgerCode,
      ledgerName: row.ledgerName || "Unknown ledger",
      profitCentre: row.profitCentre || "—",
      costCentre: row.costCentre || "—",
      notes: row.notes || "—",
      debit: Number(row.debit) || 0,
      credit: Number(row.credit) || 0,
      previousBalance: Number(row.previousBalance) || 0,
      runningBalance: Number(row.runningBalance) || 0,
    }));
  }, [appliedFilters, reportEntries]);

  const totals = reportRows.reduce((result, row) => ({ debit: result.debit + row.debit, credit: result.credit + row.credit }), { debit: 0, credit: 0 });

  const updateFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((current) => ({ ...current, [key]: value }));
  const runSearch = async () => {
    if (filters.timeline === "range" && filters.from && filters.to && filters.from > filters.to) {
      setError("The From date must be earlier than the To date.");
      return;
    }
    setError("");
    setSearching(true);
    const params = new URLSearchParams({
      companyId: activeCompany.id,
      search: filters.search,
      profitCentreCode: filters.profitCentre,
      costCentreCode: filters.costCentre,
      ledgerCode: filters.ledger,
      entryTypeCode: filters.entryType,
      fiscalYear: filters.fiscalYear,
      allDates: String(filters.timeline === "all"),
    });
    if (filters.timeline === "range") {
      if (filters.from) params.set("fromDate", filters.from);
      if (filters.to) params.set("toDate", filters.to);
    }
    try {
      const result = await apiFetch<LedgerReportResult[]>(`api/FinanceEntities/ledger-report?${params.toString()}`, {
        headers: { "X-Company-ID": activeCompany.id },
      });
      setReportEntries(result || []);
      setAppliedFilters({ ...filters });
    } catch (searchError: unknown) {
      setError(searchError instanceof Error ? searchError.message : "Unable to search ledger entries.");
    } finally {
      setSearching(false);
    }
  };
  const reset = () => {
    setFilters(initialFilters());
    setReportEntries([]);
    setAppliedFilters(null);
    setError("");
  };

  const selectedProfitCentre = profitCentres.find((item) => item.code === appliedFilters?.profitCentre)?.name || "All Profit Centres";
  const selectedCostCentre = costCentres.find((item) => item.code === appliedFilters?.costCentre)?.name || "All Cost Centres";
  const selectedEntryType = entryTypes.find((item) => item.code === appliedFilters?.entryType)?.name || "All Entry Types";
  const selectedLedger = ledgers.find((item) => item.code === appliedFilters?.ledger);
  const reportTitle = appliedFilters
    ? `General Ledger (${selectedProfitCentre} | ${selectedCostCentre} | ${selectedEntryType} | ${selectedLedger?.name || "All Chart of Accounts"} | Fiscal Year: ${appliedFilters.fiscalYear === "all" ? "All Fiscal Years" : fiscalYearLabel(appliedFilters.fiscalYear)})`
    : "General Ledger";

  const exportRows = reportRows.map((row, index) => {
    return {
      sl: index + 1,
      ...row,
      fiscalYear: fiscalYearLabel(row.fiscalYear),
      debit: row.debit ? money(row.debit, activeCompany.currency) : "",
      credit: row.credit ? money(row.credit, activeCompany.currency) : "",
      balance: `${row.runningBalance >= 0 ? "Dr" : "Cr"} ${money(Math.abs(row.runningBalance), activeCompany.currency)}`,
    };
  });

  const headers = ["SL", "Entry Type", "Fiscal Year", "Entry Code", "Profit Centre", "Cost Centre", "Ledger Code", "Ledger Name", "Debit", "Credit", "Balance", "Notes"];
  const keys = ["sl", "entryType", "fiscalYear", "entryCode", "profitCentre", "costCentre", "ledgerCode", "ledgerName", "debit", "credit", "balance", "notes"];

  const fieldClass = "h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";
  const labelClass = "mb-2 block text-sm font-bold text-slate-800";

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <header className="bg-cyan-600 px-5 py-4 text-white">
          <h1 className="text-2xl font-extrabold">General Ledger</h1>
          {/* <p className="mt-0.5 text-sm text-cyan-50">Search journal activity for {activeCompany.name}</p> */}
        </header>
        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid gap-x-6 gap-y-4 md:grid-cols-2 xl:grid-cols-[1.25fr_1.25fr_1.25fr_1.9fr_1fr_1fr]">
            <label>
              <span className={labelClass}>Code/Reference/Notes</span>
              <input value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} className={fieldClass} />
            </label>
            <label>
              <span className={labelClass}>Profit Centres</span>
              <select value={filters.profitCentre} onChange={(event) => updateFilter("profitCentre", event.target.value)} className={fieldClass}>
                <option value="all">All Profit Centres</option>
                {profitCentres.map((item) => <option key={item.code} value={item.code}>{item.code} — {item.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Cost Centres</span>
              <select value={filters.costCentre} onChange={(event) => updateFilter("costCentre", event.target.value)} className={fieldClass}>
                <option value="all">All Cost Centres</option>
                {costCentres.map((item) => <option key={item.code} value={item.code}>{item.code} — {item.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Chart of Accounts</span>
              <select value={filters.ledger} onChange={(event) => updateFilter("ledger", event.target.value)} className={fieldClass}>
                <option value="all">All Chart of Accounts</option>
                {ledgers.map((item) => <option key={item.code} value={item.code}>{item.code} — {item.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Entry Type</span>
              <select value={filters.entryType} onChange={(event) => updateFilter("entryType", event.target.value)} className={fieldClass}>
                <option value="all">All Entry Type</option>
                {entryTypes.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Fiscal Year</span>
              <select value={filters.fiscalYear} onChange={(event) => updateFilter("fiscalYear", event.target.value)} className={fieldClass}>
                <option value="all">All Fiscal Years</option>
                {fiscalYears.map((year) => <option key={year} value={year}>{fiscalYearLabel(year)}</option>)}
              </select>
            </label>
          </div>
          <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-[minmax(150px,0.65fr)_minmax(180px,1fr)_minmax(180px,1fr)_auto_auto] lg:items-end">
            <label>
              <span className={labelClass}>Timeline</span>
              <select value={filters.timeline} onChange={(event) => updateFilter("timeline", event.target.value as Filters["timeline"])} className={fieldClass}>
                <option value="range">Range</option>
                <option value="all">All Dates</option>
              </select>
            </label>
            <label>
              <span className={labelClass}>From</span>
              <input type="date" value={filters.from} disabled={filters.timeline === "all"} onChange={(event) => updateFilter("from", event.target.value)} className={`${fieldClass} disabled:bg-slate-100`} />
            </label>
            <label>
              <span className={labelClass}>To</span>
              <input type="date" value={filters.to} disabled={filters.timeline === "all"} onChange={(event) => updateFilter("to", event.target.value)} className={`${fieldClass} disabled:bg-slate-100`} />
            </label>
            <button type="button" onClick={() => void runSearch()} disabled={loading || searching} className="flex h-11 items-center justify-center gap-2 rounded-md bg-green-600 px-6 text-sm font-bold text-white transition hover:bg-green-700 disabled:opacity-60">
              <Search className="h-4 w-4" /> {searching ? "Searching…" : "Search"}
            </button>
            <button type="button" onClick={reset} className="flex h-11 items-center justify-center gap-2 rounded-md bg-rose-600 px-6 text-sm font-bold text-white transition hover:bg-rose-700">
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
          </div>
          {loading && <p className="text-sm text-slate-500">Loading ledger filters…</p>}
          {error && <p role="alert" className="text-sm font-medium text-rose-700">{error}</p>}
        </div>
      </section>

      {appliedFilters && !loading && !error && (
        <section className="report-print-area overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm print:shadow-none">
          <header className="flex flex-wrap items-center justify-between gap-3 bg-cyan-600 px-5 py-4 text-white print:bg-white print:text-slate-950">
            <h2 className="text-xl font-extrabold">General Ledger</h2>
            <div className="ml-auto flex gap-1 print:hidden">
              <button type="button" onClick={() => window.print()} className="flex h-10 items-center gap-2 rounded-md bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700"><Printer className="h-4 w-4" />Print</button>
              <button type="button" onClick={() => exportToPDF(reportTitle, exportRows, headers, keys)} className="flex h-10 items-center gap-2 rounded-md bg-slate-600 px-3 text-sm font-bold text-white hover:bg-slate-700"><FileText className="h-4 w-4" />PDF</button>
              <button type="button" onClick={() => exportToCSV(exportRows, headers, keys, "general-ledger-report")} className="flex h-10 items-center gap-2 rounded-md bg-slate-800 px-3 text-sm font-bold text-white hover:bg-slate-900"><FileSpreadsheet className="h-4 w-4" />Excel</button>
            </div>
          </header>
          <div className="p-4 sm:p-6">
          <div className="mb-5 border border-slate-200 px-4 py-4 text-center text-xl font-semibold text-slate-900">
              {selectedProfitCentre} | {selectedCostCentre} | {selectedEntryType} | {selectedLedger?.name || "All Chart of Accounts"} | Fiscal Year: {appliedFilters.fiscalYear === "all" ? "All Fiscal Years" : fiscalYearLabel(appliedFilters.fiscalYear)}
              {appliedFilters.timeline === "range" && <span className="block pt-1 text-base">({appliedFilters.from} to {appliedFilters.to})</span>}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px] border-collapse text-left text-sm">
                <thead className="text-base font-bold text-slate-900">
                  <tr>{headers.map((title) => <th key={title} className="border border-slate-200 px-3 py-3">{title}</th>)}</tr>
                </thead>
                <tbody>
                  {reportRows.map((row, index) => {
                    const balanceLabel = `${row.runningBalance >= 0 ? "Dr" : "Cr"} ${money(Math.abs(row.runningBalance), activeCompany.currency)}`;
                    return <tr key={`${row.entryCode}-${row.ledgerCode}-${index}`} className={index % 2 ? "bg-slate-100" : "bg-white"}>
                      <td className="border border-slate-200 px-3 py-3">{index + 1}</td>
                      <td className="border border-slate-200 px-3 py-3">{row.entryType}</td>
                      <td className="border border-slate-200 px-3 py-3">{fiscalYearLabel(row.fiscalYear)}</td>
                      <td className="border border-slate-200 px-3 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            const voucher = entries.find((entry) => entry.id === row.entryCode);
                            if (voucher) setSelectedVoucher(voucher);
                            else setError("Unable to open this journal voucher. Reload the report and try again.");
                          }}
                          className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900"
                        >
                          {row.entryCode}
                        </button>
                      </td>
                      <td className="border border-slate-200 px-3 py-3">{row.profitCentre}</td>
                      <td className="border border-slate-200 px-3 py-3">{row.costCentre}</td>
                      <td className="border border-slate-200 px-3 py-3">{row.ledgerCode}</td>
                      <td className="border border-slate-200 px-3 py-3">{row.ledgerName}</td>
                      <td className="border border-slate-200 px-3 py-3 text-right">{row.debit ? money(row.debit, activeCompany.currency) : ""}</td>
                      <td className="border border-slate-200 px-3 py-3 text-right">{row.credit ? money(row.credit, activeCompany.currency) : ""}</td>
                      <td className="border border-slate-200 px-3 py-3 text-right font-medium">{balanceLabel}</td>
                      <td className="border border-slate-200 px-3 py-3">{row.notes}</td>
                    </tr>;
                  })}
                  {reportRows.length === 0 && <tr><td colSpan={12} className="border border-slate-200 px-4 py-10 text-center text-slate-500">No journal entries match the selected filters.</td></tr>}
                  {reportRows.length > 0 && <tr className="bg-slate-100 font-bold text-slate-900">
                    <td colSpan={8} className="border border-slate-200 px-3 py-3 text-right">Totals</td>
                    <td className="border border-slate-200 px-3 py-3 text-right">{money(totals.debit, activeCompany.currency)}</td>
                    <td className="border border-slate-200 px-3 py-3 text-right">{money(totals.credit, activeCompany.currency)}</td>
                    <td className="border border-slate-200 px-3 py-3 text-right">{money(totals.debit - totals.credit, activeCompany.currency)}</td>
                    <td className="border border-slate-200 px-3 py-3" />
                  </tr>}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
      {selectedVoucher && (
        <VoucherDetailsModal
          entry={selectedVoucher}
          ledgers={ledgers}
          profitCentres={profitCentres}
          costCentres={costCentres}
          company={activeCompany}
          currency={activeCompany.currency}
          onClose={() => setSelectedVoucher(null)}
        />
      )}
    </div>
  );
}
